import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import Header from "@/components/Header";
import CodeEditor from "@/components/CodeEditor";
import ReviewPanel, { ReviewResult } from "@/components/ReviewPanel";
import ChatPanel from "@/components/ChatPanel";
import ChatSidebar from "@/components/ChatSidebar";
import { toast } from "sonner";

export interface Chat {
  id: string;
  title: string;
  updated_at: string;
}

export interface Message {
  role: "user" | "assistant";
  content: string;
}

const Index = () => {
  const { user } = useAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<Message[]>([]);
  const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);

  // Load chats on mount
  useEffect(() => {
    if (!user) return;
    loadChats();
  }, [user]);

  // Load messages when switching chats
  useEffect(() => {
    if (!activeChatId) {
      setChatMessages([]);
      return;
    }
    loadMessages(activeChatId);
  }, [activeChatId]);

  const loadChats = useCallback(async () => {
    const { data } = await supabase
      .from("chats")
      .select("id, title, updated_at")
      .order("updated_at", { ascending: false });
    if (data) setChats(data);
  }, []);

  const loadMessages = async (chatId: string) => {
    const { data } = await supabase
      .from("messages")
      .select("role, content")
      .eq("chat_id", chatId)
      .order("created_at", { ascending: true });
    if (data) setChatMessages(data as Message[]);
  };

  const createNewChat = async () => {
    setActiveChatId(null);
    setChatMessages([]);
    setReviewResult(null);
  };

  const selectChat = (id: string) => {
    setActiveChatId(id);
    setReviewResult(null);
  };

  const deleteChat = async (chatId: string) => {
    await supabase.from("chats").delete().eq("id", chatId);
    if (activeChatId === chatId) {
      setActiveChatId(null);
      setChatMessages([]);
    }
    loadChats();
    toast.success("Chat deleted");
  };

  const handleChatMessage = async (userMessage: string): Promise<string | null> => {
    if (!user) return null;
    let chatId = activeChatId;

    if (!chatId) {
      const title = userMessage.slice(0, 50) + (userMessage.length > 50 ? "..." : "");
      const { data: newChat, error } = await supabase
        .from("chats")
        .insert({ user_id: user.id, title })
        .select("id")
        .single();
      if (error || !newChat) {
        toast.error("Failed to create chat");
        return null;
      }
      chatId = newChat.id;
      setActiveChatId(chatId);
    }

    await supabase.from("messages").insert({
      chat_id: chatId,
      role: "user",
      content: userMessage,
    });

    return chatId;
  };

  const handleAssistantMessage = async (chatId: string, content: string) => {
    await supabase.from("messages").insert({
      chat_id: chatId,
      role: "assistant",
      content,
    });
    await supabase.from("chats").update({ updated_at: new Date().toISOString() }).eq("id", chatId);
    await loadChats();
  };

  const handleCodeReview = async (code: string, language: string) => {
    if (!code.trim()) {
      toast.error("Please enter some code to review");
      return;
    }
    setIsReviewing(true);
    setReviewResult(null);
    try {
      const { data, error } = await supabase.functions.invoke("review-code", {
        body: { code, language },
      });
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      setReviewResult({ ...data, language: data.language || language });
      toast.success("Code review complete!");
    } catch (e: any) {
      toast.error(e?.message || "Failed to review code");
    } finally {
      setIsReviewing(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      <Header />
      <div className="flex-1 flex min-h-0">
        {/* Chat History Sidebar */}
        <ChatSidebar
          chats={chats}
          activeChatId={activeChatId}
          onSelectChat={selectChat}
          onNewChat={createNewChat}
          onDeleteChat={deleteChat}
        />

        {/* Main workspace: Code Editor (left) + Right panel split (Review + Chat) */}
        <div className="flex-1 flex min-h-0">
          {/* Code Editor */}
          <div className="flex-1 border-r border-border flex flex-col min-h-0">
            <CodeEditor onSubmit={handleCodeReview} isLoading={isReviewing} />
          </div>

          {/* Right: Review on top, Chat on bottom */}
          <div className="w-[420px] flex flex-col min-h-0">
            {/* Review Panel - upper half */}
            <div className="flex-1 min-h-0 border-b border-border overflow-hidden">
              <ReviewPanel result={reviewResult} isLoading={isReviewing} />
            </div>

            {/* Chat Panel - lower half */}
            <div className="flex-1 min-h-0 overflow-hidden">
              <ChatPanel
                messages={chatMessages}
                setMessages={setChatMessages}
                onSendMessage={handleChatMessage}
                onAssistantDone={handleAssistantMessage}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
