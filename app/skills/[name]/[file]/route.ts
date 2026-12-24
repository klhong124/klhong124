import { zipSync } from "fflate";
import { skills } from "@/data/skills";
import { readSkillFiles } from "@/lib/skill-files";

/**
 * `/skills/odometer/odometer.skill`: the skill's folder as a zip, for apps that
 * install a skill from a file. Made at build time and served as a static file.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return skills.map(({ name }) => ({ name, file: `${name}.skill` }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const files = await readSkillFiles(name);
  const zip = zipSync(
    Object.fromEntries(files.map((file) => [`${name}/${file.path}`, file.bytes])),
    // A fixed date, so the same skill gives the same file on every build.
    { mtime: "2026-01-01" },
  );
  return new Response(new Uint8Array(zip), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${name}.skill"`,
    },
  });
}
