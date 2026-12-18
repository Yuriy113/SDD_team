import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

export const SKILL_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function checkSkillFrontmatter({ skillsDir }) {
  const violations = [];
  const add = (code, location, field, value, message) =>
    violations.push({ code, location, field, value, message });

  if (typeof skillsDir !== 'string' || !skillsDir || !fs.existsSync(skillsDir)) {
    add('no_skills_found', String(skillsDir ?? ''), 'skillsDir', skillsDir ?? null, 'Skills directory does not exist');
    return { ok: false, violations };
  }

  const entries = fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
  let found = 0;

  for (const entry of entries) {
    const filePath = path.join(skillsDir, entry.name, 'SKILL.md');
    if (!fs.existsSync(filePath)) continue;
    found += 1;
    const skillId = entry.name;

    if (!SKILL_ID_PATTERN.test(skillId)) {
      add('invalid_skill_id', filePath, 'skill_id', skillId, `Invalid skill directory id: ${skillId}`);
    }

    const text = fs.readFileSync(filePath, 'utf8');
    const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!match) {
      add('missing_frontmatter', filePath, 'frontmatter', null, 'SKILL.md must start with YAML frontmatter');
      continue;
    }

    let data;
    try {
      data = parse(match[1]);
    } catch (error) {
      add('invalid_frontmatter', filePath, 'frontmatter', match[1], `Invalid YAML frontmatter: ${error.message}`);
      continue;
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      add('invalid_frontmatter', filePath, 'frontmatter', data ?? null, 'Frontmatter must be a YAML mapping');
      continue;
    }

    if (typeof data.name !== 'string' || data.name.trim() === '') {
      add('empty_name', filePath, 'name', data.name ?? null, 'Frontmatter name must be a non-empty string');
    } else {
      if (!SKILL_ID_PATTERN.test(data.name)) {
        add('invalid_skill_name', filePath, 'name', data.name,
          `Skill name "${data.name}" must contain only lowercase letters, numbers, and hyphens`);
      }
      if (data.name !== skillId) {
        add('name_folder_mismatch', filePath, 'name', data.name,
          `Skill name "${data.name}" should match the folder name "${skillId}"`);
      }
    }

    if (typeof data.description !== 'string' || data.description.trim() === '') {
      add('empty_description', filePath, 'description', data.description ?? null,
        'Frontmatter description must be a non-empty string');
    }
  }

  if (found === 0) {
    add('no_skills_found', skillsDir, 'skillsDir', skillsDir, 'No SKILL.md files found');
  }

  return { ok: violations.length === 0, violations };
}
