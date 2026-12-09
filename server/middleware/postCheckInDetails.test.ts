import httpMocks from 'node-mocks-http'
import HmppsAuthClient from '../data/hmppsAuthClient'
import ESupervisionClient from '../data/eSupervisionClient'
import OffenderPhotoClient from '../data/offenderPhotoClient'
import { postCheckInDetails } from './postCheckInDetails'
import mockAppResponse from '../controllers/mocks/appResponse'
import { OffenderSetup, UploadLocationResponse } from '../data/model/esupervision'
import { CachedPersonalDetails } from '../data/Data'

jest.mock('../../logger', () => ({
  info: jest.fn(),
  error: jest.fn(),
  warn: jest.fn(),
}))

jest.mock('../data/eSupervisionClient')
jest.mock('../data/offenderPhotoClient')

jest.mock('../data/hmppsAuthClient', () => {
  return jest.fn().mockImplementation(() => {
    return {
      getSystemClientToken: jest.fn().mockImplementation(() => Promise.resolve('token-1')),
    }
  })
})

const mockGetProbationPractitioner = jest.spyOn(ESupervisionClient.prototype, 'getProbationPractitioner')
const mockPostOffenderSetup = jest.spyOn(ESupervisionClient.prototype, 'postOffenderSetup')
const mockGetProfilePhotoUploadLocation = jest.spyOn(ESupervisionClient.prototype, 'getProfilePhotoUploadLocation')
const mockPhotoApiGetProfilePhotoUploadLocation = jest.spyOn(
  OffenderPhotoClient.prototype,
  'getProfilePhotoUploadLocation',
)

const crn = 'X000001'
const id = '3fa85f64-5717-4562-b3fc-2c963f66afa6'
const setup: OffenderSetup = {
  uuid: id,
  offenderUuid: '3fa85f64-5717-4562-b3fc-2c963f66afa7',
  practitionerId: 'jane.doe',
  createdAt: '2026-08-01T09:01:00.000Z',
}
const hmppsAuthClient = new HmppsAuthClient(null) as jest.Mocked<HmppsAuthClient>

const cachedPersonalDetails = {
  offenderDetails: null,
  practitionerDetails: null,
  headerDetails: null,
  riskData: { assessments: [] },
} as CachedPersonalDetails

const startedAt = '2026-08-01T09:00:00.000Z'

const buildRequest = () =>
  httpMocks.createRequest({
    params: { crn, id },
    body: { contentSha256: 'YWJjMTIz' },
    session: {
      data: {
        esupervision: {
          [crn]: {
            [id]: {
              checkins: {
                currentEvent: 7,
                date: '1/8/2026',
                interval: 'WEEKLY',
                preferredComs: 'PHONE',
                tierBand: 'AB',
                eligibility: ['none'],
                rationale: 'Stable and low risk',
              },
              setupStartedAt: startedAt,
            },
          },
        },
        personalDetails: {
          [crn]: cachedPersonalDetails,
        },
      },
    },
  })

describe('postCheckInDetails', () => {
  let res: ReturnType<typeof mockAppResponse>

  beforeEach(() => {
    jest.clearAllMocks()
    res = mockAppResponse({ flags: { enableSentenceSelection: true } })
    mockGetProbationPractitioner.mockResolvedValue({
      code: 'ABC123',
      name: { forename: 'Jane', surname: 'Doe' },
      unallocated: false,
      username: 'jane.doe',
    })
    mockPostOffenderSetup.mockResolvedValue(setup)
    mockGetProfilePhotoUploadLocation.mockResolvedValue({} as UploadLocationResponse)
    mockPhotoApiGetProfilePhotoUploadLocation.mockResolvedValue({
      url: 'https://s3.example.test/photo',
      contentType: 'image/jpeg',
      duration: 'PT5M',
      requiredHeaders: { 'x-amz-checksum-sha256': 'YWJjMTIz' },
    })
  })

  it('records the allocated practitioner, not the signed-in user', async () => {
    await postCheckInDetails(hmppsAuthClient)(buildRequest(), res)

    expect(mockPostOffenderSetup).toHaveBeenCalledWith(expect.objectContaining({ practitionerId: 'jane.doe' }))
    expect(res.locals.user.username).not.toBe('jane.doe')
  })

  it.each([
    ['no allocated practitioner', null],
    [
      'an allocated practitioner with no username',
      { code: 'ABC123', name: { forename: 'Jane', surname: 'Doe' }, unallocated: false },
    ],
    [
      'an unallocated placeholder',
      { code: 'N01UATU', name: { forename: 'Unallocated', surname: 'Staff' }, unallocated: true, username: 'UNALLOC' },
    ],
  ])("refuses setup, with the eligibility rule's reason, for %s", async (_, practitioner) => {
    mockGetProbationPractitioner.mockResolvedValue(practitioner)
    res.locals.case = { name: { forename: 'Joe', surname: 'Bloggs' } } as typeof res.locals.case

    await expect(postCheckInDetails(hmppsAuthClient)(buildRequest(), res)).rejects.toMatchObject({
      data: {
        status: 422,
        userMessage:
          'Joe Bloggs must have probation practitioner assigned to them before they can be set up to use online check ins',
      },
    })
    expect(mockPostOffenderSetup).not.toHaveBeenCalled()
  })

  it('clears the cached personal details for the CRN once setup completes', async () => {
    const req = buildRequest()

    await postCheckInDetails(hmppsAuthClient)(req, res)

    expect(req.session.data.personalDetails[crn]).toBeUndefined()
  })

  it.each([false, undefined])('uses eSupervision for photo upload when enablePhotoApi is %s', async enabled => {
    res.locals.flags = { enablePhotoApi: enabled }
    mockGetProfilePhotoUploadLocation.mockResolvedValue({
      locationInfo: { url: 'https://legacy.example.test/photo' },
    })

    const result = await postCheckInDetails(hmppsAuthClient)(buildRequest(), res)

    expect(mockGetProfilePhotoUploadLocation).toHaveBeenCalledWith(setup, 'image/jpeg', 'YWJjMTIz')
    expect(mockPhotoApiGetProfilePhotoUploadLocation).not.toHaveBeenCalled()
    expect(result.uploadLocation.locationInfo.url).toBe('https://legacy.example.test/photo')
  })

  it('uses the photo API when enabled and normalizes its upload location for the browser', async () => {
    res.locals.flags = { enablePhotoApi: true }

    const result = await postCheckInDetails(hmppsAuthClient)(buildRequest(), res)

    expect(mockPhotoApiGetProfilePhotoUploadLocation).toHaveBeenCalledWith(setup.offenderUuid, 'image/jpeg', 'YWJjMTIz')
    expect(mockGetProfilePhotoUploadLocation).not.toHaveBeenCalled()
    expect(result.setup.uuid).toBe(id)
    expect(result.uploadLocation).toEqual({
      locationInfo: {
        url: 'https://s3.example.test/photo',
        requiredHeaders: { 'x-amz-checksum-sha256': 'YWJjMTIz' },
      },
    })
  })

  it('propagates photo API errors without retrying through eSupervision', async () => {
    res.locals.flags = { enablePhotoApi: true }
    mockPhotoApiGetProfilePhotoUploadLocation.mockRejectedValue(new Error('photo API failed'))

    await expect(postCheckInDetails(hmppsAuthClient)(buildRequest(), res)).rejects.toThrow('photo API failed')

    expect(mockGetProfilePhotoUploadLocation).not.toHaveBeenCalled()
  })

  it('rejects setup without an offender UUID rather than signing a URL for the setup UUID', async () => {
    res.locals.flags = { enablePhotoApi: true }
    mockPostOffenderSetup.mockResolvedValue({ ...setup, offenderUuid: undefined })

    await expect(postCheckInDetails(hmppsAuthClient)(buildRequest(), res)).rejects.toThrow('offender UUID')

    expect(mockPhotoApiGetProfilePhotoUploadLocation).not.toHaveBeenCalled()
    expect(mockGetProfilePhotoUploadLocation).not.toHaveBeenCalled()
  })

  it('sends the time the setup journey started', async () => {
    await postCheckInDetails(hmppsAuthClient)(buildRequest(), res)

    expect(mockPostOffenderSetup).toHaveBeenCalledWith(expect.objectContaining({ startedAt }))
  })

  it('sends the selected sentence event number when starting setup', async () => {
    await postCheckInDetails(hmppsAuthClient)(buildRequest(), res)
    expect(mockPostOffenderSetup).toHaveBeenCalledWith(expect.objectContaining({ currentEvent: 7 }))
  })

  it.each([false, undefined])('omits a saved currentEvent when the flag is %s', async enabled => {
    res.locals.flags = { enableSentenceSelection: enabled }

    await postCheckInDetails(hmppsAuthClient)(buildRequest(), res)

    expect(mockPostOffenderSetup.mock.calls[0][0]).not.toHaveProperty('currentEvent')
  })

  it('leaves startedAt unset when the session has no start time', async () => {
    const req = buildRequest()
    delete req.session.data.esupervision[crn][id].setupStartedAt

    await postCheckInDetails(hmppsAuthClient)(req, res)

    expect(mockPostOffenderSetup.mock.calls[0][0].startedAt).toBeUndefined()
  })

  it.each([
    [['none'], { accreditedProgramme: false, deviceRestriction: false, youthSentence: false }],
    ['accreditedProgramme', { accreditedProgramme: true, deviceRestriction: false, youthSentence: false }],
    [
      ['accreditedProgramme', 'youthSentence'],
      { accreditedProgramme: true, deviceRestriction: false, youthSentence: true },
    ],
  ])('sends the eligibility answers for %p', async (eligibility, eligibilityAnswers) => {
    const req = buildRequest()
    req.session.data.esupervision[crn][id].checkins.eligibility = eligibility

    await postCheckInDetails(hmppsAuthClient)(req, res)

    expect(mockPostOffenderSetup).toHaveBeenCalledWith(expect.objectContaining({ eligibilityAnswers }))
  })

  it.each(['eligibility', 'tierBand'])('does not start setup when %s is missing', async field => {
    const req = buildRequest()
    delete req.session.data.esupervision[crn][id].checkins[field]

    await expect(postCheckInDetails(hmppsAuthClient)(req, res)).rejects.toMatchObject({ status: 400 })

    expect(mockPostOffenderSetup).not.toHaveBeenCalled()
    expect(mockGetProfilePhotoUploadLocation).not.toHaveBeenCalled()
  })

  it.each(['C', 'DG'])('sends null for A/B-only answers for tier band %s', async tierBand => {
    const req = buildRequest()
    const { checkins } = req.session.data.esupervision[crn][id]
    checkins.tierBand = tierBand
    checkins.eligibility = ['accreditedProgramme', 'youthSentence']

    await postCheckInDetails(hmppsAuthClient)(req, res)

    expect(mockPostOffenderSetup).toHaveBeenCalledWith(
      expect.objectContaining({
        eligibilityAnswers: { accreditedProgramme: null, deviceRestriction: false, youthSentence: null },
      }),
    )
  })

  it('sends a standard interval with the scheduled mode and its first check-in date', async () => {
    await postCheckInDetails(hmppsAuthClient)(buildRequest(), res)

    expect(mockPostOffenderSetup).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'SCHEDULED', checkinInterval: 'WEEKLY', firstCheckin: '2026/8/01' }),
    )
  })

  // The API takes ad-hoc as a mode with no interval, and an ad-hoc setup schedules no first check in.
  it('sends ad-hoc as the mode, with no interval and no first check-in date', async () => {
    const req = buildRequest()
    const { checkins } = req.session.data.esupervision[crn][id]
    checkins.interval = 'AD_HOC'
    delete checkins.date

    await postCheckInDetails(hmppsAuthClient)(req, res)

    const body = mockPostOffenderSetup.mock.calls[0][0]
    expect(body.mode).toBe('AD_HOC')
    expect(body.checkinInterval).toBeUndefined()
    expect(body.firstCheckin).toBeUndefined()
  })

  // A date page submitted from a stale tab can store a date after ad-hoc was chosen.
  it('sends no first check-in date for ad-hoc even when a stale date is in session', async () => {
    const req = buildRequest()
    req.session.data.esupervision[crn][id].checkins.interval = 'AD_HOC'

    await postCheckInDetails(hmppsAuthClient)(req, res)

    const body = mockPostOffenderSetup.mock.calls[0][0]
    expect(body.mode).toBe('AD_HOC')
    expect(body.firstCheckin).toBeUndefined()
  })

  it('leaves the cache untouched when setup fails', async () => {
    mockPostOffenderSetup.mockRejectedValue(Object.assign(new Error('boom'), { data: { status: 500 } }))
    const req = buildRequest()

    await expect(postCheckInDetails(hmppsAuthClient)(req, res)).rejects.toThrow('boom')

    expect(req.session.data.personalDetails[crn]).toEqual(cachedPersonalDetails)
  })
})
