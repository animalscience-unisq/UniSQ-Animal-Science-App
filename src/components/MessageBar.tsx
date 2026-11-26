export default function MessageBar({ message }: { message: string | null }) {
  if (!message) return null;
  return <div className="msg-bar">{message}</div>;
}
