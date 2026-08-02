import { ProfileSettingContent } from "../../components/profile/ProfileSettingContent";

export default function StudentSettingsPage() {
  return (
    <div className="min-h-screen bg-muted/20 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <ProfileSettingContent />
      </div>
    </div>
  );
}