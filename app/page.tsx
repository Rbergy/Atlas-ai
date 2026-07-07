import ChatWindow from "@/components/ChatWindow";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-zinc-50 dark:bg-black">
      <header className="border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-black">
        <h1 className="mx-auto max-w-3xl text-lg font-semibold text-zinc-900 dark:text-zinc-50">
          Atlas AI — Travel Agent
        </h1>
      </header>
      <ChatWindow />
    </div>
  );
}
