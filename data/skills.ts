// Skill groups live in data/skills.json and are managed from the /admin dashboard.
import skillData from './skills.json'

export type SkillGroup = {
  title: string
  items: string[]
}

export const skillGroups: SkillGroup[] = skillData as SkillGroup[]
