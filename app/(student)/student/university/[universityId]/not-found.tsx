import Link from "next/link";
import { DiscoveryEmpty } from "../../_components/discovery-results";
export default function UniversityNotFound() {
  return (
    <div>
      <DiscoveryEmpty
        title="University not found"
        description="This university may no longer be available."
      />
      <Link
        href="/student/search?tab=universities"
        className="mx-auto block w-fit text-sm underline"
      >
        Explore universities
      </Link>
    </div>
  );
}
