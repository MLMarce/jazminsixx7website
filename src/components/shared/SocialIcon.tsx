import React from "react";
import {
  Globe,
  Instagram,
  Link2,
  MessageCircle,
  Send,
  Sparkles,
  Twitter,
  Video,
} from "lucide-react";

interface SocialIconProps {
  platform: string;
  className?: string;
}

export function getPlatformDisplayName(platform: string): string {
  switch (platform.toLowerCase()) {
    case "instagram":
      return "Instagram";
    case "telegram":
      return "Telegram";
    case "whatsapp":
      return "WhatsApp";
    case "x":
    case "twitter":
      return "X / Twitter";
    case "tiktok":
      return "TikTok";
    case "onlyfans":
      return "OnlyFans";
    default:
      return "Enlace";
  }
}

export function SocialIcon({
  platform,
  className = "h-4 w-4",
}: SocialIconProps) {
  const key = platform.toLowerCase();

  switch (key) {
    case "instagram":
      return <Instagram className={className} />;
    case "telegram":
      return <Send className={className} />;
    case "whatsapp":
      return <MessageCircle className={className} />;
    case "x":
    case "twitter":
      return <Twitter className={className} />;
    case "tiktok":
      return <Video className={className} />;
    case "onlyfans":
      return <Sparkles className={className} />;
    case "custom":
      return <Globe className={className} />;
    default:
      return <Link2 className={className} />;
  }
}
