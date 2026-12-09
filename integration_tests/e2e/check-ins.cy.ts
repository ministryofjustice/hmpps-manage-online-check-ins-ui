import ManageCheckins from '../pages/check-ins/manage-checkins'
import AddQuestionsPage from '../pages/check-ins/questions/add-questions'
import EditQuestionPage from '../pages/check-ins/questions/edit-question'
import ListQuestionsPage from '../pages/check-ins/questions/list-questions'
import PreviewFeelingPage from '../pages/check-ins/questions/preview/feeling'
import PreviewSupportPage from '../pages/check-ins/questions/preview/support'
import RestartContactPreferencePage from '../pages/check-ins/restart/restart-contact-preference.page'
import RestartCheckinDatePage from '../pages/check-ins/restart/restart-checkin-date.page'
import RestartCheckinFrequencyPage from '../pages/check-ins/restart/restart-checkin-frequency.page'
import RestartEditContactPreferencePage from '../pages/check-ins/restart/restart-edit-contact-preference.page'
import StopCheckins from '../pages/check-ins/stop-checkins'
import CancelCheckin from '../pages/check-ins/cancel-checkin'
import CheckYourAnswersPage from '../pages/check-ins/check-your-answers'
import CheckinConfirmationPage from '../pages/check-ins/confirmation.page'
import ConfirmContactPreferencePage from '../pages/check-ins/confirm-contact-preference'
import ContactPreferencePage from '../pages/check-ins/contact-preference'
import AccreditedProgrammeApprovalPage from '../pages/check-ins/accredited-programme-approval'
import CheckInDatePage from '../pages/check-ins/check-in-date'
import CheckInFrequencyPage from '../pages/check-ins/check-in-frequency'
import EditContactPreferencePage from '../pages/check-ins/edit-contact-preference'
import ScheduleCheckinPage from '../pages/check-ins/schedule-checkin.page'
import EligibilityCheckPage from '../pages/check-ins/eligibility/eligibility-check'
import TiersABEligibilityCheckPage from '../pages/check-ins/eligibility/tiers-a-b-eligibility-check'
import PilotCheckPage from '../pages/check-ins/eligibility/pilot-check'
import IsEligiblePage from '../pages/check-ins/eligibility/is-eligible'
import NotEligiblePage from '../pages/check-ins/eligibility/not-eligible'
import DiscussBeforeSignupPage from '../pages/check-ins/eligibility/discuss-before-signup'
import PhotoOptionsPage from '../pages/check-ins/photo-options'
import PhotoRulesPage from '../pages/check-ins/photo-rules'
import RationalePage from '../pages/check-ins/rationale'
import TakeAPhotoPage from '../pages/check-ins/take-a-photo'
import TakeAPhotoOptionsPage from '../pages/check-ins/take-a-photo-options'
import UploadAPhotoPage from '../pages/check-ins/upload-a-photo'
import ErrorPage from '../pages/error'
import SentenceSelectionPage from '../pages/check-ins/sentence-selection'
import RestartCheckYourAnswersPage from '../pages/check-ins/restart/restart-check-your-answers.page'
import RestartConfirmationPage from '../pages/check-ins/restart/restart-confirmation.page'
import { getCheckinUuid } from '../utils/common'
import type { NdeliusEvent } from '../../server/data/model/personalDetails'

// The header stub derives each CRN's tier from its last digit, so a spec picks its CRN to pick
// the tier band the eligibility rules will apply. See wiremock/mappings/eSupervisionAPI.json.
//
// X000001 is the primary case, with the full fixture the downstream specs assert against, and
// the stub's default tier is D1 so that it lands in D-G - the band that reaches the check-in frequency page
// in the fewest steps.
const CRN_TIER_AB = 'X000004'
const CRN_TIER_C = 'X000002'
const CRN_TIER_DG = 'X000001'
// The three facts the supervision-package check answers, one fixture each - see
// wiremock/mappings/eSupervisionAPI.json. X000003 answers false for the package; X000005 (tier E, so
// band D-G) is in the final third, which is blanket and so needs no particular band; X000008 is in
// early engagement and is tier A, since that fact only bites on the Tier A/B programme branch.
const CRN_NOT_ON_SUPERVISION_PACKAGE = 'X000003'
const CRN_IN_FINAL_THIRD = 'X000005'
const CRN_IN_EARLY_ENGAGEMENT = 'X000008'
// The final third is blanket, so it has to hold on every band rather than just the D-G fixture above.
// X000014 is tier A, which is the band that could hide a regression: if the rule were ever moved into
// the Tier A/B programme exclusions it would still pass on C and D-G. X000007 is tier C.
const CRN_IN_FINAL_THIRD_TIER_A = 'X000014'
const CRN_IN_FINAL_THIRD_TIER_C = 'X000007'
// Both facts at once (tier G), for the precedence between them - the package is reported first.
const CRN_NO_PACKAGE_AND_FINAL_THIRD = 'X000006'
// The two ways a tier can be unusable. X000010 answers with the score 'MISSING', which is how the
// API reports a person with no tier assigned; X000009's header endpoint 404s, which getPersonalDetails
// coerces to an empty score and which means the same thing. X000011 answers with a score that is
// present but not a tier we recognise - unexpected data, and the only one of the three that errors.
const CRN_TIER_MISSING = 'X000010'
const CRN_TIER_MISSING_NO_HEADER = 'X000009'
const CRN_TIER_UNREADABLE = 'X000011'
// X000012 has a readable tier (D1) that the header flags as provisional, so nothing but the flag
// rules the person out - the rules would otherwise take them all the way to is-eligible.
const CRN_TIER_PROVISIONAL = 'X000012'
// X000013's header answers 'NOT_SUPERVISED', which rules the person out outright.
const CRN_NOT_SUPERVISED = 'X000013'

const SENTENCE_EVENTS = [
  {
    number: 1,
    mainOffence: { code: '001', description: 'Theft' },
    sentence: {
      date: '2026-01-01',
      description: 'Community order',
      expectedEndDate: '2030-01-02',
      length: 12,
      lengthUnit: 'months',
    },
  },
  {
    number: 2,
    mainOffence: { code: '002', description: 'Burglary' },
    sentence: {
      date: '2026-01-01',
      description: 'Suspended sentence order',
      expectedEndDate: '2032-03-04',
      length: 24,
      lengthUnit: 'months',
    },
  },
]
const RESTART_CRN = 'X778160'
const RESTART_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa7'
const RESTART_ROOT = `/case/${RESTART_CRN}/appointments/check-in/manage/${RESTART_ID}`

// failOnStatusCode is for the pages that are meant to answer with an error status - cy.visit
// treats any non-2xx as a test failure otherwise, even when the error page is what we asserted on.
const loadPage = (crn: string = CRN_TIER_DG, failOnStatusCode = true) => {
  cy.task('resetMocks')
  cy.visit(`/case/${crn}/appointments/check-in/eligibility-check`, { failOnStatusCode })
}

// Every setup spec starts here: the eligibility check is the wizard's opening page, and the only
// way through to rationale, check-in frequency and beyond.
const startSetup = (crn: string = CRN_TIER_DG) => {
  loadPage(crn)
  return new EligibilityCheckPage()
}

// Tiers A and B are asked about the accredited programme and youth sentences on top of the boxes
// every tier gets, so their specs need the wider page object. The CRN is a parameter so the early
// engagement fixture, which is tier A too, can be walked through the same branch.
const startSetupTiersAB = (crn: string = CRN_TIER_AB) => {
  loadPage(crn)
  return new TiersABEligibilityCheckPage()
}

// Tiers D-G are eligible on the ESUP supervision-package answer alone and go straight from
// is-eligible to check-in frequency - the shortest route to the pages that follow eligibility.
// "None of these apply" is how an eligible person is submitted now that every other box is a
// disqualifier; validation still requires an answer.
const completeEligibilityCheck = () => {
  const checkPage = new EligibilityCheckPage()
  checkPage.getNone().click()
  checkPage.getSubmitBtn().click()
  const isEligiblePage = new IsEligiblePage()
  isEligiblePage.confirmDiscussion()
  isEligiblePage.getSubmitBtn().click()
}

// The downstream setup specs all reach their page this way. The error-scenario specs instead
// call loadPage and completeEligibilityCheck themselves, so they can stub a failing API
// response after loadPage has reset the mocks.
const passEligibilityCheck = (crn: string = CRN_TIER_DG) => {
  startSetup(crn)
  completeEligibilityCheck()
}

const passEligibilityCheckWithSentences = (events: NdeliusEvent[] = SENTENCE_EVENTS) => {
  startSetup()
  cy.task('stubSentenceEvents', { crn: CRN_TIER_DG, events })
  completeEligibilityCheck()
}

const passRestartEligibilityCheckWithSentences = (events = SENTENCE_EVENTS, currentEvent = 1) => {
  cy.task('resetMocks')
  cy.task('stubGetOffenderHeaderByCRN', RESTART_CRN)
  cy.task('stubSentenceEvents', { crn: RESTART_CRN, events, currentEvent, status: 'INACTIVE' })
  cy.visit(`${RESTART_ROOT}/restart-eligibility-check`)
  completeEligibilityCheck()
}

// The Tier A/B accredited-programme cohort is the only one that reaches approval and rationale,
// so the rationale specs come through here.
const passEligibilityCheckToRationale = () => {
  const checkPage = startSetupTiersAB()
  checkPage.getAccreditedProgramme().click()
  checkPage.getSubmitBtn().click()
  const isEligiblePage = new IsEligiblePage()
  isEligiblePage.confirmDiscussion({ accreditedProgramme: true })
  isEligiblePage.getSubmitBtn().click()
  const approvalPage = new AccreditedProgrammeApprovalPage()
  approvalPage.getCheckboxField('accreditedProgrammeApproval').click()
  approvalPage.getSubmitBtn().click()
}

// Answers the frequency and first check-in date questions with a weekly interval, landing on the
// contact preference page.
const completeFrequencyAndDate = () => {
  const frequencyPage = new CheckInFrequencyPage()
  frequencyPage.checkOnPage()
  frequencyPage.selectFrequency(0)
  frequencyPage.getSubmitBtn().click()
  const datePage = new CheckInDatePage()
  datePage.checkOnPage()
  datePage.enterDateInTwoDays()
  datePage.getSubmitBtn().click()
}

const confirmContactPreference = () => {
  const confirmContactPreferencePage = new ConfirmContactPreferencePage()
  confirmContactPreferencePage.checkOnPage()
  confirmContactPreferencePage.getConfirmPreferredComs().find('input[value="YES"]').click()
  confirmContactPreferencePage.getSubmitBtn().click()
}

const rejectContactPreferenceAndEdit = (): EditContactPreferencePage => {
  const confirmContactPreferencePage = new ConfirmContactPreferencePage()
  confirmContactPreferencePage.checkOnPage()
  confirmContactPreferencePage.getConfirmPreferredComs().find('input[value="NO"]').click()
  confirmContactPreferencePage.getSubmitBtn().click()
  const editContactPreferencePage = new EditContactPreferencePage()
  editContactPreferencePage.checkOnPage()
  return editContactPreferencePage
}

context('Appointment check-ins', () => {
  // The tier band decides which eligibility rules apply and which template renders, so there is
  // one walkthrough per band. Each uses a CRN whose stubbed tier puts it in that band.
  describe('eligibility, tiers A and B', () => {
    // Early engagement was the one box that rendered here and nowhere else; it is an API fact now, so
    // the widest template offers no box for it either.
    it('does not ask about early engagement, the one box this template used to add', () => {
      startSetupTiersAB()
      cy.get('input[value="accreditedProgramme"]').should('exist')
      cy.get('input[value="earlyEngagement"]').should('not.exist')
    })

    it('routes the accredited programme cohort through approval and rationale', () => {
      const checkPage = startSetupTiersAB()
      checkPage.getAccreditedProgramme().click()
      checkPage.getSubmitBtn().click()

      const isEligiblePage = new IsEligiblePage()
      isEligiblePage.confirmDiscussion({ accreditedProgramme: true })
      isEligiblePage.getSubmitBtn().click()

      // Only this cohort passes through approval and rationale on the way to check-in frequency.
      const approvalPage = new AccreditedProgrammeApprovalPage()
      approvalPage.getCheckboxField('accreditedProgrammeApproval').click()
      approvalPage.getSubmitBtn().click()

      const rationalePage = new RationalePage()
      rationalePage.rationaleNotes().find('textarea').type('On an accredited programme')
      rationalePage.getSubmitBtn().click()

      new CheckInFrequencyPage().checkOnPage()
    })

    // The accredited programme is the A/B route that skips the pilot question; without it the
    // pilot cohort is the only way through.
    it('asks about the pilot cohort when the person is not on an accredited programme', () => {
      const checkPage = startSetupTiersAB()
      checkPage.getNone().click()
      checkPage.getSubmitBtn().click()

      const pilotCheckPage = new PilotCheckPage()
      pilotCheckPage.getYes().click()
      pilotCheckPage.getSubmitBtn().click()

      const isEligiblePage = new IsEligiblePage()
      isEligiblePage.confirmDiscussion()
      isEligiblePage.getSubmitBtn().click()

      new CheckInFrequencyPage().checkOnPage()
    })

    // Early engagement comes from the ESUP API rather than a box, but it is still decided on the
    // submission: only the accredited-programme answer, which the form has yet to collect, makes it
    // bite. On that branch it rules the person out outright - there is no pilot question to fall
    // back on.
    it('rules the programme cohort out when the ESUP API says the person is in early engagement', () => {
      const checkPage = startSetupTiersAB(CRN_IN_EARLY_ENGAGEMENT)
      checkPage.getAccreditedProgramme().click()
      checkPage.getSubmitBtn().click()

      new NotEligiblePage()
        .getReason()
        .should('contain', 'is in Tier A and on an accredited programme, but they are in early engagement')
    })

    // Unticking the accredited programme is a real way to change this outcome, so unlike the final
    // third the page keeps the eligibility-check back link rather than sending the practitioner to
    // the case overview.
    it('offers the re-check when the programme cohort is ruled out for early engagement', () => {
      const checkPage = startSetupTiersAB(CRN_IN_EARLY_ENGAGEMENT)
      checkPage.getAccreditedProgramme().click()
      checkPage.getSubmitBtn().click()

      // The URL carries the generated setup id, so this matches the tail rather than the whole href.
      new NotEligiblePage().getBackLink().should('have.attr', 'href').and('contain', 'check-in/eligibility-check')
    })

    // Both exclusions at once share the one sentence about the programme.
    it('reads both programme exclusions as one sentence when both apply', () => {
      const checkPage = startSetupTiersAB(CRN_IN_EARLY_ENGAGEMENT)
      checkPage.getAccreditedProgramme().click()
      checkPage.getYouthSentence().click()
      checkPage.getSubmitBtn().click()

      new NotEligiblePage()
        .getReason()
        .should(
          'contain',
          'is in Tier A and on an accredited programme, but they are on a youth sentence and in early engagement',
        )
    })

    // A programme exclusion is listed alongside the shared disqualifiers rather than being dropped
    // in their favour, so the practitioner sees every reason at once.
    it('lists the programme exclusion alongside a shared disqualifier', () => {
      const checkPage = startSetupTiersAB()
      checkPage.getAccreditedProgramme().click()
      checkPage.getYouthSentence().click()
      checkPage.getRecalled().click()
      checkPage.getSubmitBtn().click()

      const notEligiblePage = new NotEligiblePage()
      notEligiblePage.getReasonBullets().should('have.length', 2)
      notEligiblePage.getReasonBullets().first().should('contain', 'has been recalled to prison')
      notEligiblePage
        .getReasonBullets()
        .last()
        .should('contain', 'is in Tier A and on an accredited programme, but they are on a youth sentence')
    })

    // Off the programme branch neither exclusion matters, so the pilot cohort still decides. This is
    // why early engagement cannot be settled before the form is answered, the way the final third is.
    it('ignores early engagement when the person is not on an accredited programme', () => {
      const checkPage = startSetupTiersAB(CRN_IN_EARLY_ENGAGEMENT)
      checkPage.getNone().click()
      checkPage.getSubmitBtn().click()

      const pilotCheckPage = new PilotCheckPage()
      pilotCheckPage.getYes().click()
      pilotCheckPage.getSubmitBtn().click()

      const isEligiblePage = new IsEligiblePage()
      isEligiblePage.confirmDiscussion()
      isEligiblePage.getSubmitBtn().click()

      // Outside the accredited programme cohort there is no approval or rationale step.
      new CheckInFrequencyPage().checkOnPage()
    })

    // Tier A/B reaching the pilot question are off the programme branch too, so both facts that
    // ruled them out are listed.
    it('rules the person out when they are not in the pilot cohort', () => {
      const checkPage = startSetupTiersAB()
      checkPage.getNone().click()
      checkPage.getSubmitBtn().click()

      const pilotCheckPage = new PilotCheckPage()
      pilotCheckPage.getNo().click()
      pilotCheckPage.getSubmitBtn().click()

      const notEligiblePage = new NotEligiblePage()
      notEligiblePage.getReason().should('contain', 'is in Tier A and')
      notEligiblePage.getReasonBullets().should('have.length', 2)
      notEligiblePage.getReasonBullets().first().should('contain', 'not on an accredited programme')
      notEligiblePage
        .getReasonBullets()
        .last()
        .should('contain', 'no people who were signed up to use online check ins before 1 October 2026')
    })

    it('shows a validation error when the pilot cohort question is not answered', () => {
      const checkPage = startSetupTiersAB()
      checkPage.getNone().click()
      checkPage.getSubmitBtn().click()

      const pilotCheckPage = new PilotCheckPage()
      pilotCheckPage.getSubmitBtn().click()
      pilotCheckPage.checkErrorSummaryBox([
        'Select if you have one or more people who started using online check ins before 1 October 2026',
      ])
    })
  })

  describe('eligibility, tier C', () => {
    // The accredited programme and youth sentence boxes are Tier A/B rules, so the tier C template
    // does not offer them at all.
    it('does not ask about the accredited programme', () => {
      startSetup(CRN_TIER_C)
      cy.get('input[value="accreditedProgramme"]').should('not.exist')
      cy.get('input[value="youthSentence"]').should('not.exist')
    })

    it('always asks about the pilot cohort', () => {
      const checkPage = startSetup(CRN_TIER_C)
      checkPage.getNone().click()
      checkPage.getSubmitBtn().click()

      const pilotCheckPage = new PilotCheckPage()
      pilotCheckPage.getYes().click()
      pilotCheckPage.getSubmitBtn().click()

      const isEligiblePage = new IsEligiblePage()
      isEligiblePage.confirmDiscussion()
      isEligiblePage.getSubmitBtn().click()

      new CheckInFrequencyPage().checkOnPage()
    })

    it('rules the person out with the tier C pilot reason', () => {
      const checkPage = startSetup(CRN_TIER_C)
      checkPage.getNone().click()
      checkPage.getSubmitBtn().click()

      const pilotCheckPage = new PilotCheckPage()
      pilotCheckPage.getNo().click()
      pilotCheckPage.getSubmitBtn().click()

      const notEligiblePage = new NotEligiblePage()
      notEligiblePage.getReason().should('contain', 'is in Tier C and you do not have people on your caseload')
    })
  })

  describe('eligibility, tiers D to G', () => {
    it('is eligible outright, with no pilot check', () => {
      const checkPage = startSetup(CRN_TIER_DG)
      checkPage.getNone().click()
      checkPage.getSubmitBtn().click()

      const isEligiblePage = new IsEligiblePage()
      isEligiblePage.confirmDiscussion()
      isEligiblePage.getSubmitBtn().click()

      new CheckInFrequencyPage().checkOnPage()
    })

    // The accredited programme route is a Tier A/B rule, so the box is not offered here either.
    it('does not ask about the accredited programme', () => {
      startSetup(CRN_TIER_DG)
      cy.get('input[value="accreditedProgramme"]').should('not.exist')
      cy.get('input[value="youthSentence"]').should('not.exist')
    })
  })

  describe('eligibility, rules that apply to every tier', () => {
    // None of the three facts the supervision-package call answers are asked about - the API supplies
    // them, so a box would only let the practitioner contradict it.
    it('does not ask the practitioner about the facts the ESUP API supplies', () => {
      startSetup()
      cy.get('input[value="supervisionPackage"]').should('not.exist')
      cy.get('input[value="finalThird"]').should('not.exist')
      cy.get('input[value="earlyEngagement"]').should('not.exist')
    })

    // A blanket failure whatever the tier - the eligibility-check form is skipped entirely since
    // no checkbox on it could change this outcome. See getEligibilityPage in check-ins.ts.
    it('sends the person straight to not-eligible when the ESUP API says they are not on a supervision package', () => {
      loadPage(CRN_NOT_ON_SUPERVISION_PACKAGE)
      new NotEligiblePage().getReason().should('contain', 'is not on a supervision package')
    })

    // Every remaining box rules the person out, so this is how an eligible person is submitted.
    it('lets the person through when none of the boxes apply', () => {
      const checkPage = startSetup()
      checkPage.getNone().click()
      checkPage.getSubmitBtn().click()

      // The Page constructor asserts the heading, so constructing it is the assertion.
      const isEligiblePage = new IsEligiblePage()
      isEligiblePage.checkOnPage()
    })

    // Leaving the group untouched is neither an answer nor a way of saying none of them apply -
    // that is what "None of these apply" is for.
    it('shows a validation error when nothing is selected', () => {
      const checkPage = startSetup()
      checkPage.getSubmitBtn().click()

      checkPage.checkErrorSummaryBox(['Select if any of these apply to the person'])
    })

    it('rules the person out when they have been recalled', () => {
      const checkPage = startSetup()
      checkPage.getRecalled().click()

      checkPage.getSubmitBtn().click()

      new NotEligiblePage().getReason().should('contain', 'has been recalled to prison')

      // A mis-answered box is the likeliest explanation, so the re-check is offered on every screen.
      cy.contains('you can go back and check eligibility again').should('exist')
    })

    // Several facts at once are listed beneath "This is because <forename>:" rather than reported
    // one at a time - the disqualifiers are whole clauses, so there is no stem above them. These are
    // the two remaining boxes that can be submitted together: the final third is an API fact now, and
    // a person it applies to never reaches the form to tick anything alongside it.
    it('lists every disqualifier when several apply', () => {
      const checkPage = startSetup()
      checkPage.getRecalled().click()
      checkPage.getDeviceRestriction().click()
      checkPage.getSubmitBtn().click()

      const notEligiblePage = new NotEligiblePage()
      notEligiblePage.getReasonBullets().should('have.length', 2)
      notEligiblePage.getReasonBullets().first().should('contain', 'has been recalled to prison')
      notEligiblePage.getReasonBullets().last().should('contain', 'cannot use a device or the internet')
    })

    it('rules the person out with a device or internet restriction', () => {
      const checkPage = startSetup()
      checkPage.getDeviceRestriction().click()
      checkPage.getSubmitBtn().click()

      new NotEligiblePage().getReason().should('contain', 'cannot use a device or the internet')
    })

    // A part-filled set of discussion boxes means the conversation with the person has not
    // happened yet, which is guidance rather than a validation error.
    it('sends the practitioner to speak to the person when the discussion is incomplete', () => {
      const checkPage = startSetup()
      checkPage.getNone().click()
      checkPage.getSubmitBtn().click()

      const isEligiblePage = new IsEligiblePage()
      isEligiblePage.getOptional().click()
      isEligiblePage.getSubmitBtn().click()

      new DiscussBeforeSignupPage().checkOnPage()
    })

    // "I have not done all of these" says outright what a part-filled set implies, and takes the
    // same route.
    it('sends the practitioner to speak to the person when they have not done all of these', () => {
      const checkPage = startSetup()
      checkPage.getNone().click()
      checkPage.getSubmitBtn().click()

      const isEligiblePage = new IsEligiblePage()
      isEligiblePage.getNotAll().click()
      isEligiblePage.getSubmitBtn().click()

      new DiscussBeforeSignupPage().checkOnPage()
    })

    // Leaving the group untouched says nothing either way, so it is a validation error rather than
    // an answer.
    it('shows a validation error when no discussion box is ticked', () => {
      const checkPage = startSetup()
      checkPage.getNone().click()
      checkPage.getSubmitBtn().click()

      const isEligiblePage = new IsEligiblePage()
      isEligiblePage.getSubmitBtn().click()

      isEligiblePage.checkErrorSummaryBox(['Select if you have discussed any of these with the person'])
    })

    // Every rule keys off the tier, so a score we cannot read is an error rather than a default band.
    // The page answers 500, which is the point - hence failOnStatusCode: false.
    it('shows an error page when the tier cannot be read', () => {
      loadPage(CRN_TIER_UNREADABLE, false)
      new ErrorPage().checkPageTitle('Sorry, there is a problem with the service')
    })

    // No header at all leaves an empty score, which says the same thing as 'MISSING' - so it rules
    // the person out with the same reason rather than erroring.
    it('rules the person out when no header details exist to carry a tier', () => {
      loadPage(CRN_TIER_MISSING_NO_HEADER)
      new NotEligiblePage()
        .getMissingTierGuidance()
        .should('contain', 'This is because they have not been assigned a Tier yet')
    })

    // A tier the API reports as 'MISSING' is a fact about the record, not a fault - so the person is
    // ruled out with a reason, without being asked any of the eligibility questions first. It is
    // worded impersonally, unlike the reasons that complete "This is because <forename> …".
    it('rules the person out without asking anything when they have no Tier yet', () => {
      loadPage(CRN_TIER_MISSING)
      const notEligiblePage = new NotEligiblePage()
      notEligiblePage
        .getMissingTierGuidance()
        .should('contain', 'This is because they have not been assigned a Tier yet')
      notEligiblePage
        .getGuidance()
        .should('contain', 'risk scores have been completed')
        .should('contain', 'You can come back and check eligibility again')
    })

    // A provisional tier reads as a real score, so only the header's flag rules the person out -
    // and it does so before any question is asked, as a missing tier does.
    it('rules the person out without asking anything when their Tier is only provisional', () => {
      loadPage(CRN_TIER_PROVISIONAL)
      const notEligiblePage = new NotEligiblePage()
      notEligiblePage
        .getProvisionalTierGuidance()
        .should('contain', 'This is because they are currently in a provisional Tier')
      notEligiblePage
        .getGuidance()
        .should('contain', 'the system has calculated their final Tier')
        .should('contain', 'You can come back and check eligibility again')
    })

    // An automatic disqualification like a missing tier, but one that cannot clear - so it lists what
    // might explain it rather than inviting the practitioner to check eligibility again.
    it('rules the person out when they are no longer being supervised', () => {
      loadPage(CRN_NOT_SUPERVISED)
      const notEligiblePage = new NotEligiblePage()
      notEligiblePage
        .getNotSupervisedGuidance()
        .should('contain', 'This is because they are not currently being supervised')
      notEligiblePage.getGuidance().should('contain', 'This could be because they have')
      notEligiblePage
        .getNotSupervisedReasons()
        .should('have.length', 3)
        .then(items => {
          expect([...items].map(item => item.textContent.trim())).to.deep.equal([
            'passed away',
            'been recalled to prison',
            'have finished their probation',
          ])
        })
      notEligiblePage.getBackLink().should('have.attr', 'href', `/case/${CRN_NOT_SUPERVISED}`)
      notEligiblePage.getSubmitBtn().should('contain', "Go to Tier's overview")
    })
  })

  // The three facts the ESUP supervision-package call supplies, in place of the checkboxes that used
  // to ask the practitioner for them. The rules themselves are covered exhaustively by the decision
  // table in server/utils/eligibilityDecisionTable.test.ts - what these specs prove is the wiring the
  // unit tests cannot see: which page the practitioner lands on, what the back link does, and that the
  // outcome survives being re-derived from session on the pages that follow.
  describe('eligibility, the facts the ESUP API supplies', () => {
    // Both of these are blanket and unconditional, so the form is skipped entirely - no box on it
    // could change the outcome, and the practitioner is never asked. Early engagement is the
    // exception and is covered in the tiers A and B block, since it needs an answer first.
    describe('settled before the form renders', () => {
      it('reports no supervision package without rendering the form', () => {
        loadPage(CRN_NOT_ON_SUPERVISION_PACKAGE)

        new NotEligiblePage().getReason().should('contain', 'is not on a supervision package')
      })

      it('reports the final third without rendering the form', () => {
        loadPage(CRN_IN_FINAL_THIRD)

        new NotEligiblePage().getReason().should('contain', 'is in the final third of their sentence')
      })

      // Neither is an answer, so going back to the check would load it and be redirected straight back
      // here. Both the back link and the button lead to the case overview instead.
      it('sends a no-package ruling to the case overview rather than the check', () => {
        loadPage(CRN_NOT_ON_SUPERVISION_PACKAGE)

        const notEligiblePage = new NotEligiblePage()
        notEligiblePage.getBackLink().should('have.attr', 'href', `/case/${CRN_NOT_ON_SUPERVISION_PACKAGE}`)
        notEligiblePage.getSubmitBtn().should('contain', 'overview')
      })

      it('sends a final-third ruling to the case overview rather than the check', () => {
        loadPage(CRN_IN_FINAL_THIRD)

        const notEligiblePage = new NotEligiblePage()
        notEligiblePage.getBackLink().should('have.attr', 'href', `/case/${CRN_IN_FINAL_THIRD}`)
        notEligiblePage.getSubmitBtn().should('contain', 'overview')
      })
    })

    // The final third sits in the shared disqualifiers rather than the Tier A/B programme exclusions,
    // so it has to rule a person out on every band. Tier A is the band that would catch a regression:
    // were the rule ever moved onto the programme branch, C and D-G would still pass.
    describe('the final third applies to every band', () => {
      // Tier A has the most ways through - the accredited programme branch and the pilot route - and
      // this beats both, so the form is never even offered.
      it('rules a tier A person out ahead of the accredited programme branch', () => {
        loadPage(CRN_IN_FINAL_THIRD_TIER_A)

        new NotEligiblePage().getReason().should('contain', 'is in the final third of their sentence')
        cy.get('input[value="accreditedProgramme"]').should('not.exist')
      })

      it('rules a tier C person out ahead of the pilot question', () => {
        loadPage(CRN_IN_FINAL_THIRD_TIER_C)

        new NotEligiblePage().getReason().should('contain', 'is in the final third of their sentence')
      })
    })

    // Both facts arrive on the same call, so something has to settle which is reported. The package
    // wins, on the GET and the POST alike - the rules decide, so the two cannot disagree.
    it('reports a missing package ahead of the final third when both apply', () => {
      loadPage(CRN_NO_PACKAGE_AND_FINAL_THIRD)

      const notEligiblePage = new NotEligiblePage()
      notEligiblePage.getReason().should('contain', 'is not on a supervision package')
      notEligiblePage.getReason().should('not.contain', 'final third')
    })

    // The facts are recorded in session by the eligibility pages, because restrictEligibilityAccess
    // re-derives the outcome on every later page and no longer has the ESUP answers to hand. Skipping
    // ahead by URL therefore has to land back on not-eligible rather than on the page asked for.
    describe('the outcome survives a skip forward by URL', () => {
      // Tier C would otherwise be asked the pilot question and Tier D-G would go straight to
      // is-eligible, so each jumps to the page its band would have reached next.
      const skips = [
        ['pilot-check', CRN_IN_FINAL_THIRD_TIER_C],
        ['is-eligible', CRN_IN_FINAL_THIRD],
      ] as const

      skips.forEach(([page, crn]) => {
        it(`bounces a final-third case that jumps straight to ${page}`, () => {
          // The ruling has to be reached first, since that is what records the facts in session.
          loadPage(crn)
          new NotEligiblePage().checkOnPage()

          cy.url().then(url => {
            const id = url.split('/appointments/')[1].split('/')[0]
            cy.visit(`/case/${crn}/appointments/${id}/check-in/${page}`)
          })

          new NotEligiblePage().checkOnPage()
        })
      })
    })
  })

  it('should be able to submit rationale details', () => {
    passEligibilityCheckToRationale()
    const rationalePage = new RationalePage()
    rationalePage.rationaleNotes().find('textarea').type('Low risk of reoffending')
    rationalePage.getSubmitBtn().click()
    new CheckInFrequencyPage().checkOnPage()
  })

  it('rationale page should fail with validation errors', () => {
    passEligibilityCheckToRationale()
    const rationalePage = new RationalePage()

    rationalePage.getSubmitBtn().click()
    rationalePage.getErrorSummaryBox().should('be.visible')
  })

  it('should skip sentence selection when there are no active events', () => {
    passEligibilityCheckWithSentences([])
    const frequencyPage = new CheckInFrequencyPage()
    frequencyPage.checkOnPage()
  })

  it('should skip sentence selection when there is one active event', () => {
    passEligibilityCheckWithSentences([SENTENCE_EVENTS[0]])
    const frequencyPage = new CheckInFrequencyPage()
    frequencyPage.checkOnPage()
  })

  it('does not offer events without a sentence', () => {
    passEligibilityCheckWithSentences([
      ...SENTENCE_EVENTS,
      { number: 99, mainOffence: { code: '099', description: 'Event without a sentence' }, sentence: null },
    ])
    const sentenceSelectionPage = new SentenceSelectionPage()
    sentenceSelectionPage.checkOnPage()

    sentenceSelectionPage.getSentences().should('have.length', 2)
    cy.contains('Event without a sentence').should('not.exist')
    cy.get('input[type="radio"][value="99"]').should('not.exist')
  })

  it('should show sentences with the furthest end date first', () => {
    passEligibilityCheckWithSentences()
    const sentenceSelectionPage = new SentenceSelectionPage()
    sentenceSelectionPage.checkOnPage()
    sentenceSelectionPage.getSentences().should('have.length', 2)
    sentenceSelectionPage
      .getSentences()
      .first()
      .should('contain.text', 'Suspended sentence order')
      .and('contain.text', '4 March 2032')
      .and('not.contain.text', 'Burglary')
      .and('not.contain.text', '24 months')
    sentenceSelectionPage
      .getSentences()
      .last()
      .should('contain.text', 'Community order')
      .and('contain.text', '2 January 2030')
      .and('not.contain.text', 'Theft')
      .and('not.contain.text', '12 months')
    sentenceSelectionPage.getSelectedSentence().should('not.exist')
  })

  it('sentence selection page should fail with validation errors', () => {
    passEligibilityCheckWithSentences()
    const sentenceSelectionPage = new SentenceSelectionPage()
    sentenceSelectionPage.checkOnPage()
    sentenceSelectionPage.getSubmitBtn().click()
    sentenceSelectionPage.checkErrorSummaryBox(['Select which sentence you want to add online check ins to'])

    getCheckinUuid().then(uuid => {
      sentenceSelectionPage.getElement(`#esupervision-X000001-${uuid}-checkins-currentEvent-error`).should($error => {
        expect($error.text().trim()).to.include('Select which sentence you want to add online check ins to')
      })
    })
  })

  it('should be able to submit sentence selection details and retain them when going back', () => {
    passEligibilityCheckWithSentences()
    const sentenceSelectionPage = new SentenceSelectionPage()
    sentenceSelectionPage.checkOnPage()
    sentenceSelectionPage.selectSentence(2)
    sentenceSelectionPage.getSubmitBtn().click()
    const frequencyPage = new CheckInFrequencyPage()
    frequencyPage.checkOnPage()
    frequencyPage.getBackLink().click()
    sentenceSelectionPage.checkOnPage()
    sentenceSelectionPage.getSelectedSentence().should('have.value', '2')
  })

  it('should be able to change the sentence from cya and submit the selected event', () => {
    passEligibilityCheckWithSentences()
    const sentenceSelectionPage = new SentenceSelectionPage()
    sentenceSelectionPage.checkOnPage()
    sentenceSelectionPage.selectSentence(2)
    sentenceSelectionPage.getSubmitBtn().click()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage.getCheckInPreferredComs().find('input[value="PHONE"]').click()
    contactPreferencePage.getSubmitBtn().click()
    confirmContactPreference()
    const takeAPhotoOptionsPage = new TakeAPhotoOptionsPage()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(1).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    const uploadAPhotoPage = new UploadAPhotoPage()
    uploadAPhotoPage.checkOnPage()
    uploadAPhotoPage.uploadPhoto('person.jpg')
    uploadAPhotoPage.continueButton().click()
    const photoRulesPage = new PhotoRulesPage()
    photoRulesPage.checkOnPage()
    photoRulesPage.getSubmitBtn().click()
    const checkYourAnswersPage = new CheckYourAnswersPage()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage.getSummaryListRowByAction('sentenceAction').should('contain.text', 'Suspended sentence order')
    checkYourAnswersPage.getElementData('sentenceAction').click()
    sentenceSelectionPage.checkOnPage()
    sentenceSelectionPage.getSelectedSentence().should('have.value', '2')
    sentenceSelectionPage.selectSentence(1)
    sentenceSelectionPage.getSubmitBtn().click()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage.getSummaryListRowByAction('sentenceAction').should('contain.text', 'Community order')
    cy.request('DELETE', 'http://localhost:9091/__admin/requests')
    checkYourAnswersPage.getSubmitBtn().click()
    const checkinConfirmationPage = new CheckinConfirmationPage()
    checkinConfirmationPage.checkOnPage()
    cy.request('POST', 'http://localhost:9091/__admin/requests/find', {
      method: 'POST',
      urlPathPattern: '/v2/offender_setup',
    }).then(({ body }) => {
      expect(body.requests).to.have.length.greaterThan(0)
      expect(JSON.parse(body.requests[0].body).currentEvent).to.equal(1)
    })
  })

  it('should skip sentence selection during reactivation when there are no active events', () => {
    passRestartEligibilityCheckWithSentences([])
    const frequencyPage = new RestartCheckinFrequencyPage()
    frequencyPage.checkOnPage()
  })

  it('should skip sentence selection during reactivation when there is one active event', () => {
    passRestartEligibilityCheckWithSentences([SENTENCE_EVENTS[0]])
    const frequencyPage = new RestartCheckinFrequencyPage()
    frequencyPage.checkOnPage()
  })

  it('blocks restart sentence GET and POST once check ins are running', () => {
    passRestartEligibilityCheckWithSentences()
    const sentenceSelectionPage = new SentenceSelectionPage()
    sentenceSelectionPage.checkOnPage()
    sentenceSelectionPage.selectSentence(2)

    cy.task('stubSentenceEvents', {
      crn: RESTART_CRN,
      events: SENTENCE_EVENTS,
      currentEvent: 1,
      status: 'VERIFIED',
    })
    sentenceSelectionPage.getSubmitBtn().click()

    new ManageCheckins().checkOnPage()
    cy.location('pathname').should('equal', RESTART_ROOT)

    cy.visit(`${RESTART_ROOT}/restart-sentence-selection`)

    new ManageCheckins().checkOnPage()
    cy.location('pathname').should('equal', RESTART_ROOT)
  })

  it('should preselect the saved sentence during reactivation when it is still active', () => {
    passRestartEligibilityCheckWithSentences()
    const sentenceSelectionPage = new SentenceSelectionPage()
    sentenceSelectionPage.checkOnPage()
    sentenceSelectionPage.getSelectedSentence().should('have.value', '1')
  })

  it('reactivation sentence selection page should fail with validation errors when the saved event is no longer active', () => {
    passRestartEligibilityCheckWithSentences(SENTENCE_EVENTS, 99)
    const sentenceSelectionPage = new SentenceSelectionPage()
    sentenceSelectionPage.checkOnPage()
    sentenceSelectionPage.getSelectedSentence().should('not.exist')
    sentenceSelectionPage.getSubmitBtn().click()
    sentenceSelectionPage.checkErrorSummaryBox(['Select which sentence you want to add online check ins to'])
    sentenceSelectionPage.selectSentence(2)
    sentenceSelectionPage.getSubmitBtn().click()
    const frequencyPage = new RestartCheckinFrequencyPage()
    frequencyPage.checkOnPage()
  })

  it('should be able to change the reactivation sentence from cya and submit the selected event', () => {
    passRestartEligibilityCheckWithSentences()
    const sentenceSelectionPage = new SentenceSelectionPage()
    sentenceSelectionPage.checkOnPage()
    sentenceSelectionPage.getSubmitBtn().click()
    const frequencyPage = new RestartCheckinFrequencyPage()
    frequencyPage.checkOnPage()
    frequencyPage.selectFrequency(4)
    frequencyPage.getSubmitBtn().click()
    const contactPreferencePage = new RestartContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage.getSubmitBtn().click()
    const checkYourAnswersPage = new RestartCheckYourAnswersPage()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage.getSummaryListRowByAction('sentenceAction').should('contain.text', 'Community order')
    checkYourAnswersPage.getElementData('sentenceAction').click()
    sentenceSelectionPage.checkOnPage()
    sentenceSelectionPage.getSelectedSentence().should('have.value', '1')
    sentenceSelectionPage.selectSentence(2)
    sentenceSelectionPage.getSubmitBtn().click()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage.getSummaryListRowByAction('sentenceAction').should('contain.text', 'Suspended sentence order')
    cy.request('DELETE', 'http://localhost:9091/__admin/requests')
    checkYourAnswersPage.getSubmitBtn().click()
    const confirmationPage = new RestartConfirmationPage()
    confirmationPage.checkOnPage()
    cy.request('POST', 'http://localhost:9091/__admin/requests/find', {
      method: 'POST',
      urlPathPattern: '/v2/offenders/.+?/reactivate',
    }).then(({ body }) => {
      expect(body.requests).to.have.length.greaterThan(0)
      expect(JSON.parse(body.requests[0].body).currentEvent).to.equal(2)
    })
  })

  it('should automatically associate the sole remaining sentence during reactivation', () => {
    passRestartEligibilityCheckWithSentences([SENTENCE_EVENTS[1]])
    const frequencyPage = new RestartCheckinFrequencyPage()
    frequencyPage.checkOnPage()
    frequencyPage.selectFrequency(4)
    frequencyPage.getSubmitBtn().click()
    const contactPreferencePage = new RestartContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage.getSubmitBtn().click()
    const checkYourAnswersPage = new RestartCheckYourAnswersPage()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage.getElement('.govuk-summary-list').should('not.contain.text', 'Suspended sentence order')
    checkYourAnswersPage.getElementData('sentenceAction').should('not.exist')
    cy.request('DELETE', 'http://localhost:9091/__admin/requests')
    checkYourAnswersPage.getSubmitBtn().click()
    const confirmationPage = new RestartConfirmationPage()
    confirmationPage.checkOnPage()
    cy.request('POST', 'http://localhost:9091/__admin/requests/find', {
      method: 'POST',
      urlPathPattern: '/v2/offenders/.+?/reactivate',
    }).then(({ body }) => {
      expect(body.requests).to.have.length.greaterThan(0)
      expect(JSON.parse(body.requests[0].body).currentEvent).to.equal(2)
    })
  })

  it('check-in frequency page should fail with validation errors', () => {
    passEligibilityCheck()
    const frequencyPage = new CheckInFrequencyPage()
    frequencyPage.checkOnPage()
    frequencyPage.getSubmitBtn().click()
    frequencyPage.checkErrorSummaryBox(['Select how often you would like the person to check in'])

    getCheckinUuid().then(uuid => {
      frequencyPage.getElement(`#esupervision-X000001-${uuid}-checkins-interval-error`).should($error => {
        expect($error.text().trim()).to.include('Select how often you would like the person to check in')
      })
    })
  })

  it('check-in date page should fail with validation errors', () => {
    passEligibilityCheck()
    const frequencyPage = new CheckInFrequencyPage()
    frequencyPage.checkOnPage()
    frequencyPage.selectFrequency(0)
    frequencyPage.getSubmitBtn().click()
    const datePage = new CheckInDatePage()
    datePage.checkOnPage()
    datePage.getSubmitBtn().click()
    datePage.checkErrorSummaryBox(['Enter the date you would like the person to complete their first check in'])

    getCheckinUuid().then(uuid => {
      datePage.getElement(`#esupervision-X000001-${uuid}-checkins-date-error`).should($error => {
        expect($error.text().trim()).to.include(
          'Enter the date you would like the person to complete their first check in',
        )
      })
    })
  })

  it('should be able to submit check-in frequency details', () => {
    passEligibilityCheck()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
  })

  it('contact preference page should fail with validation errors', () => {
    passEligibilityCheck()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage.getSubmitBtn().click()
    getCheckinUuid().then(uuid => {
      contactPreferencePage.getElement(`#esupervision-X000001-${uuid}-checkins-preferredComs-error`).should($error => {
        expect($error.text().trim()).to.include('Select how the person wants us to send a link to the service')
      })
    })
  })

  it('should be able to submit contact preference details', () => {
    passEligibilityCheck()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(0)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    confirmContactPreference()

    const photoOptionsPage = new PhotoOptionsPage()
    photoOptionsPage.checkOnPage()
  })

  it('should be able to edit contact preference details', () => {
    passEligibilityCheck()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(0)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    const editContactPreferencePage = rejectContactPreferenceAndEdit()
    editContactPreferencePage.getContactValueInput().clear().type('07700900456')
    editContactPreferencePage.getSubmitBtn().click()
    const photoOptionsPage = new PhotoOptionsPage()
    photoOptionsPage.checkOnPage()
  })

  it('should be able to choose photo options', () => {
    passEligibilityCheck()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(0)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    confirmContactPreference()
    const takeAPhotoOptionsPage = new TakeAPhotoOptionsPage()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(0).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    takeAPhotoOptionsPage.getBackLink().click()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(1).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    const uploadablePhoto = new UploadAPhotoPage()
    uploadablePhoto.checkOnPage()
    uploadablePhoto.getBackLink().click()
    takeAPhotoOptionsPage.checkOnPage()
  })

  it('should be able to upload a pic and show rules page', () => {
    passEligibilityCheck()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(0)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    confirmContactPreference()
    const takeAPhotoOptionsPage = new TakeAPhotoOptionsPage()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(0).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    takeAPhotoOptionsPage.getBackLink().click()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(1).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    const uploadAPhoto = new UploadAPhotoPage()
    uploadAPhoto.checkOnPage()
    uploadAPhoto.uploadPhoto('person.jpg')
    uploadAPhoto.continueButton().click()
    const photoRules = new PhotoRulesPage()
    photoRules.checkOnPage()
    photoRules.getBackLink().click()
    uploadAPhoto.checkOnPage()
  })

  describe('photo registration', () => {
    const wiremockAdmin = 'http://localhost:9091/__admin'
    const photoUrlPattern = '/v1/offenders/by-uuid/[^/]+/photo/reference/upload-location'
    const legacyUrlPattern = '/v2/offender_setup/[^/]+/upload_location'
    const offenderUuid = '3fa85f64-5717-4562-b3fc-2c963f66afa7'

    const setPhotoApiFlag = (enablePhotoApi: boolean) =>
      cy.task('stubFeatureFlags', {
        eligibilityFeatureToggle: false,
        mockAccreditedProgrammeTiersABToggle: false,
        enablePersonHeaderTierV3: false,
        enableSentenceSelection: true,
        useEligibilityEndpoint: false,
        enablePhotoApi,
      })

    after(() => {
      setPhotoApiFlag(false)
    })

    const flagStates = [false, true]
    flagStates.forEach(enablePhotoApi => {
      it(`completes photo registration with enablePhotoApi=${enablePhotoApi}`, () => {
        passEligibilityCheck()
        setPhotoApiFlag(enablePhotoApi)
        completeFrequencyAndDate()
        const contactPreferencePage = new ContactPreferencePage()
        contactPreferencePage.checkOnPage()
        contactPreferencePage.getCheckInPreferredComs().find('input[value="PHONE"]').click()
        contactPreferencePage.getSubmitBtn().click()
        confirmContactPreference()
        const takeAPhotoOptionsPage = new TakeAPhotoOptionsPage()
        takeAPhotoOptionsPage.checkOnPage()
        takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(1).find('.govuk-radios__input').click()
        takeAPhotoOptionsPage.getSubmitBtn().click()
        const uploadAPhoto = new UploadAPhotoPage()
        uploadAPhoto.checkOnPage()
        uploadAPhoto.uploadPhoto('person.jpg')
        uploadAPhoto.continueButton().click()
        const photoRules = new PhotoRulesPage()
        photoRules.checkOnPage()
        photoRules.getSubmitBtn().click()
        const checkYourAnswersPage = new CheckYourAnswersPage()
        checkYourAnswersPage.checkOnPage()

        getCheckinUuid().then(setupUuid => {
          cy.request('DELETE', `${wiremockAdmin}/requests`)
          checkYourAnswersPage.getSubmitBtn().click()
          new CheckinConfirmationPage().checkOnPage()

          cy.request('POST', `${wiremockAdmin}/requests/count`, {
            method: 'POST',
            urlPathPattern: enablePhotoApi ? legacyUrlPattern : photoUrlPattern,
          })
            .its('body.count')
            .should('eq', 0)

          cy.request('POST', `${wiremockAdmin}/requests/find`, {
            method: 'POST',
            urlPath: enablePhotoApi
              ? `/v1/offenders/by-uuid/${offenderUuid}/photo/reference/upload-location`
              : `/v2/offender_setup/${setupUuid}/upload_location`,
          }).then(({ body }) => {
            expect(body.requests).to.have.length(1)
            const { sha256 } = JSON.parse(body.requests[0].body)
            expect(sha256).to.match(/^[A-Za-z0-9+/]{43}=$/)
            cy.request('POST', `${wiremockAdmin}/requests/count`, {
              method: 'PUT',
              urlPath: enablePhotoApi ? '/v1/fake-photo-s3-upload' : '/v2/fake-s3-upload',
              ...(enablePhotoApi ? { headers: { 'x-amz-checksum-sha256': { equalTo: sha256 } } } : {}),
            })
              .its('body.count')
              .should('eq', 1)
          })

          cy.request('POST', `${wiremockAdmin}/requests/count`, {
            method: 'POST',
            urlPath: `/v2/offender_setup/${setupUuid}/complete`,
          })
            .its('body.count')
            .should('eq', 1)
        })
      })
    })
  })

  it('should be able to take a photo and show cya and confirm page', () => {
    passEligibilityCheck()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(0)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    confirmContactPreference()
    const takeAPhotoOptionsPage = new TakeAPhotoOptionsPage()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(0).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    takeAPhotoOptionsPage.getBackLink().click()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(0).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    const takeAPhotoPage = new TakeAPhotoPage()
    takeAPhotoPage.checkOnPage()
    takeAPhotoPage.getSubmitBtn().click()
    const photoRules = new PhotoRulesPage()
    photoRules.checkOnPage()
    photoRules.getSubmitBtn().click()
    const checkYourAnswersPage = new CheckYourAnswersPage()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage.getSubmitBtn().click()
    const checkinConfirmationPage = new CheckinConfirmationPage()
    checkinConfirmationPage.checkOnPage()
  })

  it('should be able to change options from cya', () => {
    // Via the Tier A/B accredited-programme route, because rationale is the only answer the
    // summary offers a change link for that other bands never collect.
    passEligibilityCheckToRationale()
    const rationalePage = new RationalePage()
    rationalePage.rationaleNotes().find('textarea').type('Low risk of reoffending')
    rationalePage.getSubmitBtn().click()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(0)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    confirmContactPreference()
    const takeAPhotoOptionsPage = new TakeAPhotoOptionsPage()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(0).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    takeAPhotoOptionsPage.getBackLink().click()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(0).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    const takeAPhotoPage = new TakeAPhotoPage()
    takeAPhotoPage.checkOnPage()
    takeAPhotoPage.getSubmitBtn().click()
    const photoRules = new PhotoRulesPage()
    photoRules.checkOnPage()
    photoRules.getSubmitBtn().click()
    const checkYourAnswersPage = new CheckYourAnswersPage()
    checkYourAnswersPage.checkOnPage()

    // Rationale change
    checkYourAnswersPage
      .getSummaryListRowByAction('rationaleAction')
      .find('.govuk-summary-list__value')
      .should('contain.text', 'Low risk of reoffending')
    checkYourAnswersPage.getElementData('rationaleAction').click()
    rationalePage.checkOnPage()
    rationalePage.rationaleNotes().find('textarea').clear()
    rationalePage.rationaleNotes().find('textarea').type('Hard for them to travel to the office')
    rationalePage.getSubmitBtn().click()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage
      .getSummaryListRowByAction('rationaleAction')
      .find('.govuk-summary-list__value')
      .should('contain.text', 'Hard for them to travel to the office')

    // Date change
    checkYourAnswersPage.getElementData('dateAction').click()
    const datePage = new CheckInDatePage()
    datePage.checkOnPage()
    datePage.getSubmitBtn().click()
    checkYourAnswersPage.checkOnPage()

    // Frequency change: the first check-in date is already on file, so this returns straight to
    // the summary without showing the date page again.
    checkYourAnswersPage
      .getSummaryListRowByAction('intervalAction')
      .find('.govuk-summary-list__value')
      .should('contain.text', 'Every week')
    checkYourAnswersPage.getElementData('intervalAction').click()
    const frequencyPage = new CheckInFrequencyPage()
    frequencyPage.checkOnPage()
    frequencyPage.selectFrequency(2)
    frequencyPage.getSubmitBtn().click()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage
      .getSummaryListRowByAction('intervalAction')
      .find('.govuk-summary-list__value')
      .should('contain.text', 'Every 4 weeks')

    // Contact preference change
    checkYourAnswersPage
      .getSummaryListRowByAction('preferredComsAction')
      .find('.govuk-summary-list__value')
      .should('contain.text', 'Text message')
    checkYourAnswersPage.getElementData('preferredComsAction').click()
    contactPreferencePage.checkOnPage()
    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(1)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    confirmContactPreference()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage
      .getSummaryListRowByAction('preferredComsAction')
      .find('.govuk-summary-list__value')
      .should('contain.text', 'Email')

    // Email
    checkYourAnswersPage.getElementData('checkInEmailAction').click()
    const editContactPreferencePage = new EditContactPreferencePage()
    editContactPreferencePage.checkOnPage()
    editContactPreferencePage
      .getAlert()
      .should('be.visible')
      .and('contain', 'If you change contact details here, this will update the record in NDelius.')
    editContactPreferencePage.getSubmitBtn().click()
    checkYourAnswersPage.checkOnPage()

    // photo options
    checkYourAnswersPage
      .getSummaryListRowByAction('photoUploadOptionAction')
      .find('.govuk-summary-list__value')
      .should('contain.text', 'Take a photo using this device')
    checkYourAnswersPage.getElementData('photoUploadOptionAction').click()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(1).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    const uploadAPhoto = new UploadAPhotoPage()
    uploadAPhoto.checkOnPage()
    uploadAPhoto.uploadPhoto('person.jpg')
    uploadAPhoto.continueButton().click()

    photoRules.checkOnPage()
    photoRules.getSubmitBtn().click()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage
      .getSummaryListRowByAction('photoUploadOptionAction')
      .find('.govuk-summary-list__value')
      .should('contain.text', 'Upload a photo')
  })
})

context('check-ins error scenario ', () => {
  it('should show error page when update fails with 404 HTTP response code', () => {
    loadPage()
    cy.task('stubUpdatePersonalContact404Response')
    completeEligibilityCheck()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(0)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    const editContactPreferencePage = rejectContactPreferenceAndEdit()
    editContactPreferencePage.getContactValueInput().clear().type('07700900456')
    editContactPreferencePage.getSubmitBtn().click()
    const errorPage = new ErrorPage()
    errorPage.checkPageTitle('Page not found')
  })

  it('should show error page when update fails with 500 HTTP response code', () => {
    loadPage()
    cy.task('stubUpdatePersonalContact500Response')
    completeEligibilityCheck()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(0)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    const editContactPreferencePage = rejectContactPreferenceAndEdit()
    editContactPreferencePage.getContactValueInput().clear().type('07700900456')
    editContactPreferencePage.getSubmitBtn().click()
    const errorPage = new ErrorPage()
    errorPage.checkPageTitle('Sorry, there is a problem with the service')
  })

  it('should be able to show error message when same phone / email already registered', () => {
    loadPage()
    cy.task('stubOffenderSetup422Response')
    completeEligibilityCheck()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(0)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    confirmContactPreference()
    const takeAPhotoOptionsPage = new TakeAPhotoOptionsPage()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(0).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    takeAPhotoOptionsPage.getBackLink().click()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(1).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    const uploadAPhoto = new UploadAPhotoPage()
    uploadAPhoto.checkOnPage()
    uploadAPhoto.uploadPhoto('person.jpg')
    uploadAPhoto.continueButton().click()
    const photoRules = new PhotoRulesPage()
    photoRules.checkOnPage()
    photoRules.getSubmitBtn().click()
    const checkYourAnswersPage = new CheckYourAnswersPage()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage.getSubmitBtn().click()
    checkYourAnswersPage
      .getErrorText()
      .should(
        'contain.text',
        "The email address or phone number you've entered is already associated with another person",
      )
  })

  it('should be able to show check ins registration error message', () => {
    loadPage()
    cy.task('stubOffenderSetup500Response')
    completeEligibilityCheck()
    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(0)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    confirmContactPreference()
    const takeAPhotoOptionsPage = new TakeAPhotoOptionsPage()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(0).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    takeAPhotoOptionsPage.getBackLink().click()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(1).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    const uploadAPhoto = new UploadAPhotoPage()
    uploadAPhoto.checkOnPage()
    uploadAPhoto.uploadPhoto('person.jpg')
    uploadAPhoto.continueButton().click()
    const photoRules = new PhotoRulesPage()
    photoRules.checkOnPage()
    photoRules.getSubmitBtn().click()
    const checkYourAnswersPage = new CheckYourAnswersPage()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage.getSubmitBtn().click()
    checkYourAnswersPage.getErrorText().should('contain.text', 'An error occurred during registration')
  })

  it('should be able to show error page, when checkin registration fails', () => {
    loadPage()
    cy.task('stubOffenderSetupComplete500Response')
    completeEligibilityCheck()

    completeFrequencyAndDate()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()

    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(0)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    confirmContactPreference()
    const takeAPhotoOptionsPage = new TakeAPhotoOptionsPage()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(0).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    takeAPhotoOptionsPage.getBackLink().click()
    takeAPhotoOptionsPage.checkOnPage()

    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(1).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    const uploadAPhoto = new UploadAPhotoPage()
    uploadAPhoto.checkOnPage()
    uploadAPhoto.uploadPhoto('person.jpg')
    uploadAPhoto.continueButton().click()
    const photoRules = new PhotoRulesPage()
    photoRules.checkOnPage()

    photoRules.getSubmitBtn().click()
    const checkYourAnswersPage = new CheckYourAnswersPage()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage.getSubmitBtn().click()
    cy.get('h1').should('contain.text', 'Sorry, there is a problem with the service')
    cy.get('body')
      .should('contain.text', 'Try again later.')
      .and(
        'contain.text',
        'Any information you entered has not been saved. When the service is available, you will need to start again.',
      )
  })
})

context('check-ins overview and manage pages', () => {
  it('should be able to stop check in', () => {
    cy.task('resetMocks')
    cy.visit(`/case/X778160/appointments/check-in/manage`)
    const manageCheckins = new ManageCheckins()
    manageCheckins.checkOnPage()
    manageCheckins.getElementData('stop-checkin-btn').click()

    const stopCheckIn = new StopCheckins()
    stopCheckIn.checkOnPage()

    stopCheckIn.getSubmitBtn().click()

    stopCheckIn.checkErrorSummaryBox([
      'Enter the reason for stopping',
      'Select yes if the reason for stopping includes sensitive information',
    ])
    stopCheckIn.getElementData('stop-checkin-reason').find('textarea').type('No longer available')

    stopCheckIn.getElementData('sensitiveContact').find('input[type="radio"][value="false"]').click({ force: true })

    cy.intercept(
      'POST',
      '/case/X778160/appointments/check-in/manage/3fa85f64-5717-4562-b3fc-2c963f66afa7/stop-checkin',
    ).as('stopCheckin')

    stopCheckIn.getSubmitBtn().click()

    cy.wait('@stopCheckin').then(({ response }) => {
      expect(response?.headers.location).to.eq(
        '/case/X778160/appointments/check-in/manage/3fa85f64-5717-4562-b3fc-2c963f66afa7',
      )
    })
  })
  describe('cancelling the upcoming check in', () => {
    const overview = '/case/X778160/appointments/check-in/manage'
    const overviewWithId = `${overview}/3fa85f64-5717-4562-b3fc-2c963f66afa7`
    const cancelUrl = `${overviewWithId}/cancel-checkin`

    it('does not offer to cancel when the upcoming check in does not exist yet', () => {
      cy.task('resetMocks')
      cy.visit(overview)
      const manageCheckins = new ManageCheckins()
      manageCheckins.checkOnPage()
      manageCheckins.getCancelCheckinLink().should('not.exist')

      // Nor can the page be reached directly.
      cy.visit(cancelUrl)
      manageCheckins.checkOnPage()
    })

    it('cancels the open check in with a reason and confirms on the overview', () => {
      cy.task('resetMocks')
      cy.task('stubCancellableCheckin')
      cy.task('stubCancelCheckin')
      cy.visit(overview)
      const manageCheckins = new ManageCheckins()
      manageCheckins.checkOnPage()
      manageCheckins.getCancelCheckinLink().should('contain.text', 'Cancel check in').click()

      const cancelCheckin = new CancelCheckin()
      cancelCheckin.checkOnPage()
      cancelCheckin.getIntro().should('contain.text', 'Learn more about cancelling an online check in')
      cancelCheckin.getGoBackLink().should('contain.text', 'Go back to online check ins')

      cancelCheckin.getSubmitBtn().click()
      cancelCheckin.checkErrorSummaryBox([
        'Enter reason for cancelling',
        'Select if the reason for cancelling includes sensitive information',
      ])

      cancelCheckin.getReason().type('Attending in person instead')
      cancelCheckin.getSensitiveOption('false').click({ force: true })

      cy.intercept('POST', cancelUrl).as('cancelCheckin')
      cancelCheckin.getSubmitBtn().click()
      cy.wait('@cancelCheckin').then(({ response }) => {
        expect(response?.headers.location).to.eq(overviewWithId)
      })

      manageCheckins.checkOnPage()
      manageCheckins
        .getUpdateBanner()
        .should('contain.text', 'Upcoming online check in cancelled')
        .and('contain.text', 'Joe will get a notification that the check in has been cancelled')
    })

    it('offers to cancel a check in that is still to come, alongside changing its questions', () => {
      cy.task('resetMocks')
      cy.task('stubCancellableCheckin', 5)
      cy.visit(overview)
      const manageCheckins = new ManageCheckins()
      manageCheckins.checkOnPage()
      manageCheckins.getCancelCheckinLink().should('contain.text', 'Cancel check in')
      cy.contains('a', 'Change questions').should('exist')

      manageCheckins.getCancelCheckinLink().click()
      const cancelCheckin = new CancelCheckin()
      cancelCheckin.checkOnPage()
      cancelCheckin.getIntro().should('contain.text', 'Learn more about cancelling an online check in')
    })

    it('explains on the overview when the check in can no longer be cancelled', () => {
      cy.task('resetMocks')
      cy.task('stubCancellableCheckin')
      cy.task('stubCancelCheckinConflict')
      cy.visit(cancelUrl)
      const cancelCheckin = new CancelCheckin()
      cancelCheckin.checkOnPage()
      cancelCheckin.getReason().type('Attending in person instead')
      cancelCheckin.getSensitiveOption('true').click({ force: true })
      cancelCheckin.getSubmitBtn().click()

      const manageCheckins = new ManageCheckins()
      manageCheckins.checkOnPage()
      manageCheckins
        .getWarningBanner()
        .should('contain.text', 'The online check in for Joe could not be cancelled')
        .and('contain.text', 'already been submitted, missed or cancelled, or online check ins have stopped')
      manageCheckins.getUpdateBanner().should('not.exist')
    })
  })

  it('should be able to stop and restart online check ins', () => {
    cy.task('resetMocks')
    cy.task('stubGetStoppedOffenderByCRN', 'X778160')
    cy.task('stubGetOffenderHeaderByCRN', 'X778160')
    cy.visit(
      `/case/X778160/appointments/check-in/manage/3fa85f64-5717-4562-b3fc-2c963f66afa7/restart-eligibility-check`,
    )
    const eligibilityPage = new EligibilityCheckPage()
    eligibilityPage.checkOnPage()
    eligibilityPage.getNone().click()
    eligibilityPage.getSubmitBtn().click()

    const isEligiblePage = new IsEligiblePage()
    isEligiblePage.checkOnPage()
    isEligiblePage.confirmDiscussion()
    isEligiblePage.getSubmitBtn().click()

    const restartFrequencyPage = new RestartCheckinFrequencyPage()
    restartFrequencyPage.checkOnPage()
    restartFrequencyPage.selectFrequency(0)
    restartFrequencyPage.getSubmitBtn().click()

    const restartDatePage = new RestartCheckinDatePage()
    restartDatePage.checkOnPage()
    restartDatePage.enterDateInTwoDays()
    restartDatePage.getSubmitBtn().click()

    const restartContactPage = new RestartContactPreferencePage()
    restartContactPage.checkOnPage()
    restartContactPage.getCheckInPreferredComs().find('input[value="PHONE"]').should('be.checked')
    restartContactPage.getMobileNumberChangeLink().click()
    const restartEditPage = new RestartEditContactPreferencePage()
    restartEditPage.checkOnPage()
    restartEditPage.getAlert().should('be.visible').and('contain.text', 'update the record in NDelius')
    restartEditPage.getMobileInput().clear().type('07700900123')
    restartEditPage.getSubmitBtn().click()
  })
})
context('check-ins add questions pages', () => {
  it('should allow a user to start the add questions to online check ins journey', () => {
    cy.task('resetMocks')
    cy.task('stubGetQuestionsTemplates')
    cy.task('stubGetUpcomingCheckinQuestions')
    cy.task('stubGetUpcomingCheckinQuestionItems')
    cy.task('stubAssignQuestions')
    cy.task('stubGetOffenderByCRN', 'X000001')
    cy.visit('/case/X000001/appointments/check-in/manage/3fa85f64-5717-4562-b3fc-2c963f66afa7/questions/add')
    const addQuestionsPage = new AddQuestionsPage()
    addQuestionsPage.checkOnPage()
  })

  it('should allow a user to view the default questions preview pages', () => {
    cy.task('resetMocks')
    cy.task('stubGetQuestionsTemplates')
    cy.task('stubGetUpcomingCheckinQuestions')
    cy.task('stubGetUpcomingCheckinQuestionItems')
    cy.task('stubAssignQuestions')
    cy.task('stubGetOffenderByCRN', 'X000001')

    cy.visit('/case/X000001/appointments/check-in/manage/3fa85f64-5717-4562-b3fc-2c963f66afa7/questions/add')
    const addQuestionsPage = new AddQuestionsPage()
    addQuestionsPage.checkOnPage()
    addQuestionsPage.getElement('.govuk-table').should('contain.text', 'How have you been feeling')
    addQuestionsPage.getElement('.govuk-table').should('contain.text', 'Is there anything you need support with')
    addQuestionsPage.clickPreviewFeeling()
    const feelingPreview = new PreviewFeelingPage()
    feelingPreview.checkOnPage()
    feelingPreview.getElement('.govuk-textarea').first().should('have.attr', 'readonly')
    feelingPreview.clickBackToQuestions()
    addQuestionsPage.checkOnPage()
    addQuestionsPage.clickPreviewSupport()
    const supportPreview = new PreviewSupportPage()
    supportPreview.checkOnPage()
    supportPreview.clickBackToQuestions()
    addQuestionsPage.checkOnPage()
    addQuestionsPage.clickCancel()
    new ManageCheckins().checkOnPage()
  })

  it('should show the "Add question" button for additional custom questions', () => {
    cy.task('resetMocks')
    cy.task('stubGetQuestionsTemplates')
    cy.task('stubGetUpcomingCheckinQuestions')
    cy.task('stubGetUpcomingCheckinQuestionItems')
    cy.task('stubAssignQuestions')
    cy.task('stubGetOffenderByCRN', 'X000001')

    cy.visit('/case/X000001/appointments/check-in/manage/3fa85f64-5717-4562-b3fc-2c963f66afa7/questions/add')
    const addQuestionsPage = new AddQuestionsPage()
    addQuestionsPage.getElement('[data-qa="add-question-btn"]').should('be.visible')
  })

  it('should show the "Save questions" button', () => {
    cy.task('resetMocks')
    cy.task('stubGetQuestionsTemplates')
    cy.task('stubGetUpcomingCheckinQuestions')
    cy.task('stubGetUpcomingCheckinQuestionItems')
    cy.task('stubAssignQuestions')
    cy.task('stubGetOffenderByCRN', 'X000001')

    cy.visit('/case/X000001/appointments/check-in/manage/3fa85f64-5717-4562-b3fc-2c963f66afa7/questions/add')
    const addQuestionsPage = new AddQuestionsPage()
    addQuestionsPage.getElement('[data-qa="save-questions-btn"]').should('be.visible')
  })

  it('should show the "cancel and go back" button ', () => {
    cy.task('resetMocks')
    cy.task('stubGetQuestionsTemplates')
    cy.task('stubGetUpcomingCheckinQuestions')
    cy.task('stubGetUpcomingCheckinQuestionItems')
    cy.task('stubAssignQuestions')
    cy.task('stubGetOffenderByCRN', 'X000001')

    cy.visit('/case/X000001/appointments/check-in/manage/3fa85f64-5717-4562-b3fc-2c963f66afa7/questions/add')
    const addQuestionsPage = new AddQuestionsPage()
    addQuestionsPage.getElement('[data-qa="cancel-link"]').should('be.visible')
  })

  it('should trigger validation errors when trying to save a blank custom question', () => {
    cy.task('resetMocks')
    cy.task('stubGetQuestionsTemplates')
    cy.task('stubGetUpcomingCheckinQuestions')
    cy.task('stubGetUpcomingCheckinQuestionItems')
    cy.task('stubAssignQuestions')
    cy.task('stubGetOffenderByCRN', 'X000001')

    cy.visit('/case/X000001/appointments/check-in/manage/3fa85f64-5717-4562-b3fc-2c963f66afa7/questions/add')

    const addQuestionsPage = new AddQuestionsPage()
    addQuestionsPage.clickAddQuestion()

    const listQuestionsPage = new ListQuestionsPage()
    listQuestionsPage.clickAddTemplateByIndex(0)

    const editQuestionPage = new EditQuestionPage()
    editQuestionPage.clickContinue()

    editQuestionPage.checkValidationError('Enter what you want to ask the person')
  })

  it('should allow a user to add, edit, and delete a custom question', () => {
    cy.task('resetMocks')
    cy.task('stubGetQuestionsTemplates')
    cy.task('stubGetUpcomingCheckinQuestions')
    cy.task('stubGetUpcomingCheckinQuestionItems')
    cy.task('stubAssignQuestions')
    cy.task('stubGetOffenderByCRN', 'X000001')

    cy.visit('/case/X000001/appointments/check-in/manage/3fa85f64-5717-4562-b3fc-2c963f66afa7/questions/add')

    const addQuestionsPage = new AddQuestionsPage()

    // Add "How has [your unpaid work] been going recently?"
    addQuestionsPage.clickAddQuestion()
    const listQuestionsPage = new ListQuestionsPage()
    listQuestionsPage.clickAddTemplateByIndex(0)

    const editQuestionPage = new EditQuestionPage()
    editQuestionPage.enterDraftQuestionInput('your unpaid work')
    editQuestionPage.clickContinue()

    addQuestionsPage.checkOnPage()
    addQuestionsPage.verifyQuestionInList('your unpaid work')

    // Edit "How has [your college course] been going recently?"
    addQuestionsPage.clickEditForQuestion(0)

    editQuestionPage.checkOnPage()
    editQuestionPage.enterDraftQuestionInput('your college course')
    editQuestionPage.clickContinue()

    addQuestionsPage.checkOnPage()
    addQuestionsPage.verifyQuestionInList('your college course')
    addQuestionsPage.verifyQuestionNotInList('your unpaid work')

    // Delete
    addQuestionsPage.clickDeleteForQuestion(0)

    addQuestionsPage.checkOnPage()
    addQuestionsPage.verifyQuestionNotInList('your college course')
  })

  it('should allow a user to write their own question', () => {
    cy.task('resetMocks')
    cy.task('stubGetQuestionsTemplates')
    cy.task('stubGetUpcomingCheckinQuestions')
    cy.task('stubGetUpcomingCheckinQuestionItems')
    cy.task('stubAssignQuestions')
    cy.task('stubGetOffenderByCRN', 'X000001')

    cy.visit('/case/X000001/appointments/check-in/manage/3fa85f64-5717-4562-b3fc-2c963f66afa7/questions/add')

    const addQuestionsPage = new AddQuestionsPage()
    addQuestionsPage.clickAddQuestion()
    const listQuestionsPage = new ListQuestionsPage()

    // Continue with nothing written
    listQuestionsPage.clickContinue()
    listQuestionsPage.checkOnPage()
    listQuestionsPage.checkErrorSummaryBox(['Enter what you want to ask the person'])
    listQuestionsPage.checkValidationError('Enter what you want to ask the person')

    // A missing question mark is added
    listQuestionsPage.enterBespokeQuestion('Have you managed to speak to your landlord')
    listQuestionsPage.clickContinue()

    addQuestionsPage.checkOnPage()
    addQuestionsPage.verifyQuestionInList('Have you managed to speak to your landlord?')

    // Edit the whole question
    addQuestionsPage.clickEditForQuestion(0)
    const editQuestionPage = new EditQuestionPage('Write your own question')
    editQuestionPage.enterDraftQuestionInput('Have you managed to speak to your landlord about the repairs')
    editQuestionPage.clickContinue()

    addQuestionsPage.checkOnPage()
    addQuestionsPage.verifyQuestionInList('Have you managed to speak to your landlord about the repairs?')
    addQuestionsPage.verifyQuestionNotInList('your landlord?')

    // Delete
    addQuestionsPage.clickDeleteForQuestion(0)
    addQuestionsPage.checkOnPage()
    addQuestionsPage.verifyQuestionNotInList('landlord')
  })

  it('should enforce the maximum limit of 3 custom questions', () => {
    cy.task('resetMocks')
    cy.task('stubGetQuestionsTemplates')
    cy.task('stubGetUpcomingCheckinQuestions')
    cy.task('stubGetUpcomingCheckinQuestionItems')
    cy.task('stubAssignQuestions')
    cy.task('stubGetOffenderByCRN', 'X000001')
    cy.visit('/case/X000001/appointments/check-in/manage/3fa85f64-5717-4562-b3fc-2c963f66afa7/questions/add')
    const addQuestionsPage = new AddQuestionsPage()

    // Add "How has [your apprenticeship] been going recently?"
    addQuestionsPage.clickAddQuestion()
    const listQuestionsPage = new ListQuestionsPage()
    listQuestionsPage.clickAddTemplateByIndex(0)
    const editQuestionPage = new EditQuestionPage()
    editQuestionPage.checkOnPage()
    editQuestionPage.enterDraftQuestionInput('your apprenticeship')
    editQuestionPage.clickContinue()

    // Add "How have things been feeling [at home] recently?"
    addQuestionsPage.checkOnPage()
    addQuestionsPage.clickAddQuestion()
    listQuestionsPage.checkOnPage()
    listQuestionsPage.clickAddTemplateByIndex(1)
    editQuestionPage.checkOnPage()
    editQuestionPage.enterDraftQuestionInput('at home')
    editQuestionPage.clickContinue()

    // Add "How is [your physical health]?"
    addQuestionsPage.checkOnPage()
    addQuestionsPage.clickAddQuestion()
    listQuestionsPage.checkOnPage()
    listQuestionsPage.clickAddTemplateByIndex(1)
    editQuestionPage.checkOnPage()
    editQuestionPage.enterDraftQuestionInput('your physical health')
    editQuestionPage.clickContinue()
    addQuestionsPage.checkOnPage()
    addQuestionsPage.verifyQuestionInList('your apprenticeship')
    addQuestionsPage.verifyQuestionInList('at home')
    addQuestionsPage.verifyQuestionInList('your physical health')
    addQuestionsPage.verifyAddQuestionButtonDisabled()
  })
})

// Ad-hoc is the frequency radio for a person whose check ins the practitioner books one at a
// time. It schedules no first check in, so the date page is skipped and nothing dated is shown.
context('ad-hoc check-ins setup', () => {
  const AD_HOC_OPTION = 4

  const chooseAdHoc = () => {
    const frequencyPage = new CheckInFrequencyPage()
    frequencyPage.checkOnPage()
    frequencyPage.selectFrequency(AD_HOC_OPTION)
    frequencyPage.getSubmitBtn().click()
  }

  // Contact preference through to check your answers, uploading a photo.
  const completeContactAndPhoto = () => {
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage
      .getCheckInPreferredComs()
      .find('.govuk-radios__item')
      .eq(0)
      .find('.govuk-radios__input')
      .click()
    contactPreferencePage.getSubmitBtn().click()
    confirmContactPreference()
    const takeAPhotoOptionsPage = new TakeAPhotoOptionsPage()
    takeAPhotoOptionsPage.checkOnPage()
    takeAPhotoOptionsPage.getPhotoOptions().find('.govuk-radios__item').eq(1).find('.govuk-radios__input').click()
    takeAPhotoOptionsPage.getSubmitBtn().click()
    const uploadAPhoto = new UploadAPhotoPage()
    uploadAPhoto.checkOnPage()
    uploadAPhoto.uploadPhoto('person.jpg')
    uploadAPhoto.continueButton().click()
    const photoRules = new PhotoRulesPage()
    photoRules.checkOnPage()
    photoRules.getSubmitBtn().click()
    const checkYourAnswersPage = new CheckYourAnswersPage()
    checkYourAnswersPage.checkOnPage()
    return checkYourAnswersPage
  }

  it('skips the date page and goes straight to contact preference', () => {
    passEligibilityCheck()
    chooseAdHoc()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage.getBackLink().should('have.attr', 'href').and('include', '/check-in/check-in-frequency')
  })

  // The validator re-renders the page itself, so it has to know the setup is ad-hoc too.
  it('keeps the back link on the frequency page when contact preference fails validation', () => {
    passEligibilityCheck()
    chooseAdHoc()
    const contactPreferencePage = new ContactPreferencePage()
    contactPreferencePage.checkOnPage()
    contactPreferencePage.getSubmitBtn().click()
    contactPreferencePage.checkErrorSummaryBox(['Select how the person wants us to send a link to the service'])
    contactPreferencePage.getBackLink().should('have.attr', 'href').and('include', '/check-in/check-in-frequency')
  })

  it('leaves the date off check your answers and confirms with a call to schedule a check in', () => {
    passEligibilityCheck()
    chooseAdHoc()
    const checkYourAnswersPage = completeContactAndPhoto()
    checkYourAnswersPage
      .getSummaryListRowByAction('intervalAction')
      .find('.govuk-summary-list__value')
      .should('contain.text', "I'll schedule them one at a time")
    cy.get('[data-qa="dateAction"]').should('not.exist')

    // Completing setup creates the offender record the confirmation page links through to.
    cy.task('stubGetAdHocOffenderByCRN', CRN_TIER_DG)
    checkYourAnswersPage.getSubmitBtn().click()
    const confirmationPage = new CheckinConfirmationPage()
    confirmationPage.checkOnPage()
    confirmationPage.getPanel().should('not.contain.text', 'Starting')
    confirmationPage.getWhatHappensNext().should('contain.text', 'You can only schedule one online check in at a time.')
    cy.contains('a', 'Schedule a check in').click()
    const schedulePage = new ScheduleCheckinPage()
    schedulePage.checkOnPage()
    schedulePage.getDatePickerInput().should('be.visible')
  })

  it('asks for a date when a change of answer moves to an interval, and drops it on moving back', () => {
    passEligibilityCheck()
    chooseAdHoc()
    const checkYourAnswersPage = completeContactAndPhoto()

    checkYourAnswersPage.getElementData('intervalAction').click()
    const frequencyPage = new CheckInFrequencyPage()
    frequencyPage.checkOnPage()
    frequencyPage.selectFrequency(0)
    frequencyPage.getSubmitBtn().click()
    const datePage = new CheckInDatePage()
    datePage.checkOnPage()
    datePage.enterDateInTwoDays()
    datePage.getSubmitBtn().click()
    checkYourAnswersPage.checkOnPage()
    checkYourAnswersPage
      .getSummaryListRowByAction('intervalAction')
      .find('.govuk-summary-list__value')
      .should('contain.text', 'Every week')
    cy.get('[data-qa="dateAction"]').should('exist')

    checkYourAnswersPage.getElementData('intervalAction').click()
    frequencyPage.checkOnPage()
    frequencyPage.selectFrequency(AD_HOC_OPTION)
    frequencyPage.getSubmitBtn().click()
    checkYourAnswersPage.checkOnPage()
    cy.get('[data-qa="dateAction"]').should('not.exist')
  })
})
