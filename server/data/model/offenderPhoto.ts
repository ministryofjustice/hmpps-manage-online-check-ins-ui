export interface OffenderPhotoUploadLocationResponse {
  url: string
  contentType: string
  duration: string
  requiredHeaders: Record<string, string>
}

export interface OffenderPhotoUrlResponse {
  url: string
}

export interface OffenderPhotoStatusResponse {
  uploaded: boolean
}

export interface OffenderPhotoCoordinatesResponse {
  bucket: string
  key: string
}
