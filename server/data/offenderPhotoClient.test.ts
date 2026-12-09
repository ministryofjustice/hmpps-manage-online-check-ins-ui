import nock from 'nock'
import config from '../config'
import { OffenderPhotoUploadLocationResponse } from './model/offenderPhoto'
import { isValidHost } from '../utils/isValidHost'
import { isValidPath } from '../utils/isValidPath'
import OffenderPhotoClient from './offenderPhotoClient'

jest.mock('../utils/isValidHost', () => ({ isValidHost: jest.fn() }))
jest.mock('../utils/isValidPath', () => ({ isValidPath: jest.fn() }))

const mockedIsValidHost = isValidHost as jest.MockedFunction<typeof isValidHost>
const mockedIsValidPath = isValidPath as jest.MockedFunction<typeof isValidPath>

describe('OffenderPhotoClient', () => {
  const uuid = '3fa85f64-5717-4562-b3fc-2c963f66afa6'
  const referencePath = `/v1/offenders/by-uuid/${uuid}/photo/reference`
  let fakePhotoApi: nock.Scope
  let client: OffenderPhotoClient

  beforeEach(() => {
    jest.clearAllMocks()
    mockedIsValidHost.mockReturnValue(true)
    mockedIsValidPath.mockReturnValue(true)
    fakePhotoApi = nock(config.apis.offenderPhotoApi.url).matchHeader('authorization', 'Bearer token-1')
    client = new OffenderPhotoClient('token-1')
  })

  afterEach(() => {
    jest.resetAllMocks()
    nock.cleanAll()
    nock.restore()
    nock.activate()
  })

  it('POSTs the upload hash to the photo API and returns its upload location', async () => {
    const response: OffenderPhotoUploadLocationResponse = {
      url: 'https://s3.example.test/photo',
      contentType: 'image/jpeg',
      duration: 'PT5M',
      requiredHeaders: { 'x-amz-checksum-sha256': 'YWJjMTIz' },
    }

    fakePhotoApi
      .post(`${referencePath}/upload-location`, { sha256: 'YWJjMTIz' })
      .query({ 'content-type': 'image/jpeg' })
      .reply(200, response)

    await expect(client.getProfilePhotoUploadLocation(uuid, 'image/jpeg', 'YWJjMTIz')).resolves.toEqual(response)
  })

  it('gets the presigned read URL', async () => {
    const response = { url: 'https://s3.example.test/reference-photo' }
    fakePhotoApi.get(`${referencePath}/url`).reply(200, response)
    await expect(client.getProfilePhotoUrl(uuid)).resolves.toEqual(response)
  })

  it.each([true, false])('returns the reported upload status: %s', async uploaded => {
    fakePhotoApi.get(`${referencePath}/status`).reply(200, { uploaded })
    await expect(client.getProfilePhotoStatus(uuid)).resolves.toEqual({ uploaded })
  })

  it('gets the reference photo bucket and key', async () => {
    const response = { bucket: 'photo-bucket', key: `setup-${uuid}` }
    fakePhotoApi.get(`${referencePath}/coords`).reply(200, response)
    await expect(client.getProfilePhotoCoordinates(uuid)).resolves.toEqual(response)
  })

  it.each([403, 503])('propagates HTTP %s instead of reporting an absent photo', async status => {
    fakePhotoApi.persist().get(`${referencePath}/status`).reply(status, { status })
    await expect(client.getProfilePhotoStatus(uuid)).rejects.toMatchObject({ status })
  })
})
