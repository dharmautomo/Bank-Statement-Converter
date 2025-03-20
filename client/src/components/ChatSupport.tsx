export default function ChatSupport() {
  return (
    <div className="fixed bottom-6 right-6">
      <button 
        className="w-12 h-12 rounded-full bg-primary shadow-lg flex items-center justify-center text-white hover:bg-primary/90 transition focus:outline-none focus:ring-2 focus:ring-primary/50"
        onClick={() => window.alert("Chat support feature would be implemented here")}
      >
        <span className="material-icons">chat</span>
      </button>
    </div>
  );
}
