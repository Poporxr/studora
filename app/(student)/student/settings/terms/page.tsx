import { StudentSettingsPolicyPage } from "../_components/student-settings-policy-page";
import { termsPolicy } from "../_components/policy-content";

export default function StudentTermsPage() {
  return <StudentSettingsPolicyPage {...termsPolicy} />;
}
