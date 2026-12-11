import { createI18n } from 'vue-i18n';
import { watch } from 'vue';
import { currentLocale, DEFAULT_LOCALE } from '@/lib/locale';
import { queryClient } from '@/lib/plugins/vue-query';
import idAssessment from '@/locales/id/assessment.json';
import idAuth from '@/locales/id/auth.json';
import idChat from '@/locales/id/chat.json';
import idCommon from '@/locales/id/common.json';
import idChats from '@/locales/id/chats.json';
import idCompanyAdmin from '@/locales/id/companyAdmin.json';
import idCompanyAssessment from '@/locales/id/companyAssessment.json';
import idCompanyOps from '@/locales/id/companyOps.json';
import idCompanyPortal from '@/locales/id/companyPortal.json';
import idHealthInsurance from '@/locales/id/healthInsurance.json';
import idGuidanceJournal from '@/locales/id/guidanceJournal.json';
import idDashboard from '@/locales/id/dashboard.json';
import idFeedback from '@/locales/id/feedback.json';
import idGuardian from '@/locales/id/guardian.json';
import idLanding from '@/locales/id/landing.json';
import idNotifications from '@/locales/id/notifications.json';
import idPlatform from '@/locales/id/platform.json';
import idSchoolAcademic from '@/locales/id/schoolAcademic.json';
import idSchoolFeedback from '@/locales/id/schoolFeedback.json';
import idSchoolPeople from '@/locales/id/schoolPeople.json';
import idSchoolPlacement from '@/locales/id/schoolPlacement.json';
import idSchoolMous from '@/locales/id/schoolMous.json';
import idPublicVerification from '@/locales/id/publicVerification.json';
import idSchoolCertificateTemplates from '@/locales/id/schoolCertificateTemplates.json';
import idSchoolLetterNumbering from '@/locales/id/schoolLetterNumbering.json';
import idSchoolReports from '@/locales/id/schoolReports.json';
import idSettings from '@/locales/id/settings.json';
import idStudentAttendance from '@/locales/id/studentAttendance.json';
import idStudentJournal from '@/locales/id/studentJournal.json';
import idStudentServices from '@/locales/id/studentServices.json';
import idSystem from '@/locales/id/system.json';
import idLayout from '@/locales/id/layout.json';
import idMenu from '@/locales/id/menu.json';
import idPageTitles from '@/locales/id/pageTitles.json';
import idPairing from '@/locales/id/pairing.json';
import idUi from '@/locales/id/ui.json';
import idTour from '@/locales/id/tour.json';
import enAssessment from '@/locales/en/assessment.json';
import enAuth from '@/locales/en/auth.json';
import enChat from '@/locales/en/chat.json';
import enCommon from '@/locales/en/common.json';
import enChats from '@/locales/en/chats.json';
import enCompanyAdmin from '@/locales/en/companyAdmin.json';
import enCompanyAssessment from '@/locales/en/companyAssessment.json';
import enCompanyOps from '@/locales/en/companyOps.json';
import enCompanyPortal from '@/locales/en/companyPortal.json';
import enHealthInsurance from '@/locales/en/healthInsurance.json';
import enGuidanceJournal from '@/locales/en/guidanceJournal.json';
import enDashboard from '@/locales/en/dashboard.json';
import enFeedback from '@/locales/en/feedback.json';
import enGuardian from '@/locales/en/guardian.json';
import enLanding from '@/locales/en/landing.json';
import enNotifications from '@/locales/en/notifications.json';
import enPlatform from '@/locales/en/platform.json';
import enSchoolAcademic from '@/locales/en/schoolAcademic.json';
import enSchoolFeedback from '@/locales/en/schoolFeedback.json';
import enSchoolPeople from '@/locales/en/schoolPeople.json';
import enSchoolPlacement from '@/locales/en/schoolPlacement.json';
import enSchoolMous from '@/locales/en/schoolMous.json';
import enPublicVerification from '@/locales/en/publicVerification.json';
import enSchoolCertificateTemplates from '@/locales/en/schoolCertificateTemplates.json';
import enSchoolLetterNumbering from '@/locales/en/schoolLetterNumbering.json';
import enSchoolReports from '@/locales/en/schoolReports.json';
import enSettings from '@/locales/en/settings.json';
import enStudentAttendance from '@/locales/en/studentAttendance.json';
import enStudentJournal from '@/locales/en/studentJournal.json';
import enStudentServices from '@/locales/en/studentServices.json';
import enSystem from '@/locales/en/system.json';
import enLayout from '@/locales/en/layout.json';
import enMenu from '@/locales/en/menu.json';
import enPageTitles from '@/locales/en/pageTitles.json';
import enPairing from '@/locales/en/pairing.json';
import enUi from '@/locales/en/ui.json';
import enTour from '@/locales/en/tour.json';

const idMessages = { common: idCommon, assessment: idAssessment, auth: idAuth, layout: idLayout, menu: idMenu, pageTitles: idPageTitles, ui: idUi, tour: idTour, chat: idChat, landing: idLanding, pairing: idPairing, dashboard: idDashboard, feedback: idFeedback, guardian: idGuardian, notifications: idNotifications, settings: idSettings, chats: idChats, system: idSystem, platform: idPlatform, studentAttendance: idStudentAttendance, studentJournal: idStudentJournal, studentServices: idStudentServices, companyAdmin: idCompanyAdmin, companyAssessment: idCompanyAssessment, companyOps: idCompanyOps, companyPortal: idCompanyPortal, healthInsurance: idHealthInsurance, guidanceJournal: idGuidanceJournal, schoolReports: idSchoolReports, schoolPeople: idSchoolPeople, schoolAcademic: idSchoolAcademic, schoolFeedback: idSchoolFeedback, schoolPlacement: idSchoolPlacement, schoolMous: idSchoolMous, publicVerification: idPublicVerification,schoolCertificateTemplates: idSchoolCertificateTemplates, schoolLetterNumbering: idSchoolLetterNumbering };
const enMessages = { common: enCommon, assessment: enAssessment, auth: enAuth, layout: enLayout, menu: enMenu, pageTitles: enPageTitles, ui: enUi, tour: enTour, chat: enChat, landing: enLanding, pairing: enPairing, dashboard: enDashboard, feedback: enFeedback, guardian: enGuardian, notifications: enNotifications, settings: enSettings, chats: enChats, system: enSystem, platform: enPlatform, studentAttendance: enStudentAttendance, studentJournal: enStudentJournal, studentServices: enStudentServices, companyAdmin: enCompanyAdmin, companyAssessment: enCompanyAssessment, companyOps: enCompanyOps, companyPortal: enCompanyPortal, healthInsurance: enHealthInsurance, guidanceJournal: enGuidanceJournal, schoolReports: enSchoolReports, schoolPeople: enSchoolPeople, schoolAcademic: enSchoolAcademic, schoolFeedback: enSchoolFeedback, schoolPlacement: enSchoolPlacement, schoolMous: enSchoolMous, publicVerification: enPublicVerification,schoolCertificateTemplates: enSchoolCertificateTemplates, schoolLetterNumbering: enSchoolLetterNumbering };

export const i18n = createI18n({
  legacy: false,
  locale: currentLocale.value,
  fallbackLocale: DEFAULT_LOCALE,
  messages: {
    id: idMessages,
    en: enMessages,
  },
});

watch(currentLocale, (locale) => {
  i18n.global.locale.value = locale;
  queryClient.invalidateQueries();
});
