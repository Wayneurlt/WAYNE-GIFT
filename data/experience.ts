// Work history lives in data/experience.json (most recent first) and is managed
// from the /admin dashboard.
import experienceData from './experience.json'

export type ExperienceItem = {
  period: string
  title: string
  company: string
  highlights?: string[]
}

export const experience: ExperienceItem[] = experienceData as ExperienceItem[]
