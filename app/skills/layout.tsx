import { SiteHeader } from "@/components/layout/site-header";

export default function SkillsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      {children}
    </>
  );
}
