import { StudentSettingsPolicyPage } from "../_components/student-settings-policy-page";
import { cookiesPolicy } from "../_components/policy-content";

export default function StudentCookiesPage() {
  return <StudentSettingsPolicyPage {...cookiesPolicy} />;
}
