import {
  BookOpen,
  Briefcase,
  Cpu,
  Globe,
  GraduationCap,
  Laptop,
  Sparkles,
  TrendingUp,
} from "lucide-react";

interface CategoryIconProps {
  iconName: string;
  className?: string;
}

export function CategoryIcon({ iconName, className = "h-4 w-4" }: CategoryIconProps) {
  switch (iconName) {
    case "Sparkles":
      return <Sparkles className={className} />;
    case "GraduationCap":
      return <GraduationCap className={className} />;
    case "Globe":
      return <Globe className={className} />;
    case "Cpu":
      return <Cpu className={className} />;
    case "Laptop":
      return <Laptop className={className} />;
    case "TrendingUp":
      return <TrendingUp className={className} />;
    case "BookOpen":
      return <BookOpen className={className} />;
    case "Briefcase":
      return <Briefcase className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}
