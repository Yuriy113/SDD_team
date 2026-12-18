import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkSkillFrontmatter, SKILL_ID_PATTERN } from './helpers/skill-frontmatter.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillsDir = path.join(root, '.agents/skills');

const withSkillCase = ({ id, content, includeSkillFile = true }) => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'task003-skill-'));
  const directory = path.join(tempRoot, 'skills', id);
  fs.mkdirSync(directory, { recursive: true });
  const filePath = path.join(directory, 'SKILL.md');
  if (includeSkillFile) fs.writeFileSync(filePath, content);
  return { tempRoot, skillsRoot: path.join(tempRoot, 'skills'), filePath };
};

const codesOf = (result) => result.violations.map((violation) => violation.code).sort();

test('TEST-035: built-in skills use lowercase-hyphen ids matching frontmatter name', () => {
  const result = checkSkillFrontmatter({ skillsDir });
  assert.equal(result.ok, true, JSON.stringify(result.violations, null, 2));
  assert.deepEqual(result.violations, []);

  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  const skillSection = readme.split('### Add a skill')[1]?.split('### Add a role')[0] || '';
  assert.ok(skillSection.length > 0, 'README must contain the Add a skill section');
  assert.match(skillSection, /lowercase letters, numbers, and hyphens/);
  assert.match(skillSection, /match the skill folder id/i);
  assert.match(skillSection, /name: ui-ux-design/);
  assert.doesNotMatch(skillSection, /name: UI\/UX Design/);
  assert.equal(SKILL_ID_PATTERN.test('quality-gates'), true);
  assert.equal(SKILL_ID_PATTERN.test('quality_gates'), false);
});

test('TEST-035: skill frontmatter negative cases return isolated diagnostics', () => {
  const emptyRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'task003-skill-'));
  try {
    const skills = path.join(emptyRoot, 'empty-skills');
    fs.mkdirSync(skills, { recursive: true });
    const empty = checkSkillFrontmatter({ skillsDir: skills });
    assert.equal(empty.ok, false);
    assert.deepEqual(codesOf(empty), ['no_skills_found']);
  } finally {
    fs.rmSync(emptyRoot, { recursive: true, force: true });
  }

  const cases = [
    {
      name: 'missing frontmatter',
      id: 'alpha-skill',
      content: '# Alpha Skill\n\nNo frontmatter.\n',
      expectedCodes: ['missing_frontmatter'],
      expectedFields: { frontmatter: null },
    },
    {
      name: 'invalid YAML frontmatter',
      id: 'alpha-skill',
      content: '---\nname: [unterminated\n---\n# Alpha\n',
      expectedCodes: ['invalid_frontmatter'],
      expectedFields: { frontmatter: 'name: [unterminated' },
    },
    {
      name: 'empty name and description',
      id: 'alpha-skill',
      content: '---\nname: ""\ndescription: ""\n---\n# Alpha\n',
      expectedCodes: ['empty_description', 'empty_name'],
      expectedFields: { name: '', description: '' },
    },
    {
      name: 'valid regex but folder mismatch',
      id: 'alpha-skill',
      content: '---\nname: beta-skill\ndescription: Valid description\n---\n# Beta\n',
      expectedCodes: ['name_folder_mismatch'],
      expectedFields: { name: 'beta-skill' },
    },
    {
      name: 'invalid characters in id and name',
      id: 'Bad_Skill',
      content: '---\nname: Bad_Skill\ndescription: Valid description\n---\n# Bad\n',
      expectedCodes: ['invalid_skill_id', 'invalid_skill_name'],
      expectedFields: { skill_id: 'Bad_Skill', name: 'Bad_Skill' },
    },
    {
      name: 'double hyphen',
      id: 'bad--skill',
      content: '---\nname: bad--skill\ndescription: Valid description\n---\n# Bad\n',
      expectedCodes: ['invalid_skill_id', 'invalid_skill_name'],
      expectedFields: { skill_id: 'bad--skill', name: 'bad--skill' },
    },
    {
      name: 'leading hyphen',
      id: '-bad-skill',
      content: '---\nname: -bad-skill\ndescription: Valid description\n---\n# Bad\n',
      expectedCodes: ['invalid_skill_id', 'invalid_skill_name'],
      expectedFields: { skill_id: '-bad-skill', name: '-bad-skill' },
    },
    {
      name: 'trailing hyphen',
      id: 'bad-',
      content: '---\nname: bad-\ndescription: Valid description\n---\n# Bad\n',
      expectedCodes: ['invalid_skill_id', 'invalid_skill_name'],
      expectedFields: { skill_id: 'bad-', name: 'bad-' },
    },
    {
      name: 'title case name',
      id: 'quality-gates',
      content: '---\nname: Quality Gates\ndescription: Valid description\n---\n# Quality Gates\n',
      expectedCodes: ['invalid_skill_name', 'name_folder_mismatch'],
      expectedFields: { name: 'Quality Gates' },
    },
  ];

  for (const testCase of cases) {
    const fixture = withSkillCase({ id: testCase.id, content: testCase.content });
    try {
      const result = checkSkillFrontmatter({ skillsDir: fixture.skillsRoot });
      assert.equal(result.ok, false, testCase.name);
      assert.deepEqual(codesOf(result), [...testCase.expectedCodes].sort(), testCase.name);
      for (const [field, expectedValue] of Object.entries(testCase.expectedFields)) {
        const diagnostic = result.violations.find((violation) => violation.field === field);
        assert.ok(diagnostic, `${testCase.name}: missing diagnostic for field ${field}`);
        assert.equal(diagnostic.location, fixture.filePath);
        assert.equal(diagnostic.value, expectedValue);
        assert.ok(typeof diagnostic.message === 'string' && diagnostic.message.length > 0);
      }
    } finally {
      fs.rmSync(fixture.tempRoot, { recursive: true, force: true });
    }
  }
});
