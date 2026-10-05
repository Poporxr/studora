import { StudentChatsClient } from "./student-chats-client";

export default function ChatsPage() {
  return (
    <StudentChatsClient
      androidUrl={process.env.NEXT_PUBLIC_ANDROID_APP_URL}
      iosUrl={process.env.NEXT_PUBLIC_IOS_APP_URL}
    />
  );
}
