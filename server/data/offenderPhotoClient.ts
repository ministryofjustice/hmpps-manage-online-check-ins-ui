import config from '../config'
import type {
  OffenderPhotoCoordinatesResponse,
  OffenderPhotoStatusResponse,
  OffenderPhotoUploadLocationResponse,
  OffenderPhotoUrlResponse,
} from './model/offenderPhoto'
import RestClient from './restClient'

const referencePath = (offenderUuid: string) => `/v1/offenders/by-uuid/${offenderUuid}/photo/reference`

export default class OffenderPhotoClient extends RestClient {
  constructor(token: string) {
    super('HMPPS Offender Photo API', config.apis.offenderPhotoApi, token)
  }

  async getProfilePhotoUploadLocation(
    offenderUuid: string,
    photoContentType: string,
    contentSha256Base64: string,
  ): Promise<OffenderPhotoUploadLocationResponse> {
    return this.post<OffenderPhotoUploadLocationResponse>({
      path: `${referencePath(offenderUuid)}/upload-location`,
      query: { 'content-type': photoContentType },
      headers: { 'Content-Type': 'application/json' },
      data: { sha256: contentSha256Base64 },
      errorMessage: 'Failed to fetch check-in upload location',
    })
  }

  getProfilePhotoUrl(offenderUuid: string): Promise<OffenderPhotoUrlResponse> {
    return this.get({ path: `${referencePath(offenderUuid)}/url` })
  }

  getProfilePhotoStatus(offenderUuid: string): Promise<OffenderPhotoStatusResponse> {
    return this.get({ path: `${referencePath(offenderUuid)}/status` })
  }

  getProfilePhotoCoordinates(offenderUuid: string): Promise<OffenderPhotoCoordinatesResponse> {
    return this.get({ path: `${referencePath(offenderUuid)}/coords` })
  }
}
