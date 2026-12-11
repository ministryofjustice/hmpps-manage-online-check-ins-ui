import { AuthOptions, asUser } from '@ministryofjustice/hmpps-rest-client'
import { ArnsComponents } from '@ministryofjustice/hmpps-arns-frontend-components-lib'
import { Request, Response } from 'express'
import { Route } from '../@types'
import { HmppsAuthClient } from '../data'
import { CachedPersonalDetails } from '../data/Data'
import ESupervisionClient from '../data/eSupervisionClient'
import renderError from './renderError'
import { OffenderByCRNResponse } from '../data/model/esupervision'
import { getManagedByDetails } from '../utils/getManagedByDetails'
import config from '../config'
import logger from '../../logger'

type PartialOffenderByCRNResponse = Partial<OffenderByCRNResponse>

const shouldBypassCache = () => !config.production

function readCache(req: Request, crn: string): CachedPersonalDetails | undefined {
  return shouldBypassCache() ? undefined : req.session.data?.personalDetails?.[crn]
}

function writeCache(req: Request, crn: string, details: CachedPersonalDetails): void {
  req.session.data ??= {}
  req.session.data.personalDetails ??= {}
  req.session.data.personalDetails[crn] = details
}

async function fetchPersonalDetails(
  eSupervisionClient: ESupervisionClient,
  arnsComponents: ArnsComponents,
  authOptions: AuthOptions,
  crn: string,
): Promise<CachedPersonalDetails> {
  const [offenderDetails, practitionerDetails, headerDetails, riskData] = await Promise.all([
    eSupervisionClient.getOffenderByCRN(crn),
    // Only the header and the allocation check need the practitioner, so a failed lookup must not
    // take the whole page down. It is left undefined, never cached as null, so the next request
    // retries it and the allocation check can tell a failure from a 404.
    eSupervisionClient.getProbationPractitioner(crn).catch((error: Error): undefined => {
      logger.warn(`Practitioner details unavailable for ${crn}: ${error.message}`)
      return undefined
    }),
    eSupervisionClient.getOffenderHeaderByCRN(crn),
    arnsComponents.getRiskData(authOptions, 'crn', crn),
  ])
  return { offenderDetails, practitionerDetails, headerDetails, riskData }
}

async function resolveOffenderDetails(
  eSupervisionClient: ESupervisionClient,
  crn: string,
  offenderDetails: PartialOffenderByCRNResponse | null,
): Promise<PartialOffenderByCRNResponse | null> {
  if (offenderDetails !== null) {
    return offenderDetails
  }
  const caseDetails = await eSupervisionClient.getPersonalDetails(crn)
  if (!caseDetails) {
    return null
  }
  return {
    details: {
      name: caseDetails.name,
      dateOfBirth: caseDetails.dateOfBirth,
      dateOfDeath: caseDetails.dateOfDeath,
      mobile: caseDetails.mobile,
      email: caseDetails.email,
      events: caseDetails.events,
    },
  }
}

// Every page renders the person's name/contact details in its heading via res.locals.case.
function applyHeaderLocals(res: Response, crn: string, details: CachedPersonalDetails): void {
  const { offenderDetails, practitionerDetails, headerDetails, riskData } = details
  res.locals.case = {
    crn,
    name: {
      forename: offenderDetails.details?.name?.forename ?? '',
      surname: offenderDetails.details?.name?.surname ?? '',
    },
    dateOfBirth: offenderDetails.details?.dateOfBirth ?? '',
    dateOfDeath: offenderDetails.details?.dateOfDeath ?? undefined,
    mobileNumber: offenderDetails.details?.mobile ?? '',
    email: offenderDetails.details?.email ?? '',
  }
  res.locals.riskData = riskData
  res.locals.headerPersonName = res.locals.case.name
  res.locals.headerCRN = crn
  res.locals.headerDob = res.locals.case.dateOfBirth
  res.locals.personPhotoSrc = offenderDetails.photoUrl
  res.locals.tierScore = headerDetails?.tierScore || ''
  res.locals.tierDetailsLink = headerDetails?.tierDetailsLink || ''
  // An absent flag means the tier is settled: only an explicit true says the score is provisional.
  res.locals.tierProvisional = headerDetails?.tierProvisional === true
  res.locals.overallRisk = headerDetails?.overallRisk || ''
  res.locals.practitioner = practitionerDetails
  res.locals.managedBy = getManagedByDetails(crn, practitionerDetails)
}

export const getPersonalDetails = (
  hmppsAuthClient: HmppsAuthClient,
  arnsComponents: ArnsComponents,
  { refresh = false, refreshEvents = false }: { refresh?: boolean; refreshEvents?: boolean } = {},
): Route<Promise<void>> => {
  return async (req, res, next) => {
    const { crn } = req.params as Record<string, string>
    const token = await hmppsAuthClient.getSystemClientToken(res.locals.user.username)
    const eSupervisionClient = new ESupervisionClient(token)

    let details = refresh ? undefined : readCache(req, crn)
    // A cache entry written before practitioner details were always fetched has none, so it is
    // treated as stale, or allocated cases would render as unallocated.
    if (!details || details.practitionerDetails === undefined) {
      const authOptions = asUser(res.locals.user.token)
      details = await fetchPersonalDetails(eSupervisionClient, arnsComponents, authOptions, crn)
      writeCache(req, crn, details)
    }

    const offenderDetails = await resolveOffenderDetails(eSupervisionClient, crn, details.offenderDetails)
    if (offenderDetails === null) {
      return renderError(404)(req, res)
    }

    let sentenceEvents = offenderDetails.details?.events ?? []
    if (refreshEvents && res.locals.flags?.enableSentenceSelection === true && details.offenderDetails) {
      const personalDetails = await eSupervisionClient.getPersonalDetails(crn)
      if (!personalDetails) return renderError(404)(req, res)
      sentenceEvents = personalDetails.events ?? []
    }

    // Someone who has passed away cannot use online check ins, so a bookmarked page goes back to the case.
    if (res.locals.flags?.blockDeceasedCheckins === true && offenderDetails.details?.dateOfDeath) {
      const mpopBaseUrl = config.managePeopleOnProbation.link.replace(/\/$/, '')
      return res.redirect(`${mpopBaseUrl}/case/${encodeURIComponent(crn)}`)
    }

    applyHeaderLocals(res, crn, { ...details, offenderDetails })
    res.locals.sentenceEvents = sentenceEvents

    return next()
  }
}
