import ISSLandingPage from '@components/ISSLandingPage';
import Hero from '@components/Hero';
import Chatbot from '@components/chatbot';

function ChatbotPage() {
  return <Chatbot />;
}

export default function Home() {
  return (
    <main className="bg-black text-white min-h-screen">
      <Hero />
   
    </main>
  );
}

// Optionally export ChatbotPage as a named export if needed elsewhere
export { ChatbotPage };