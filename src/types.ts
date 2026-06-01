export interface Message {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  isVoicePlaying?: boolean;
}

export interface Experience {
  role: string;
  company: string;
  period: string;
  bullets: string[];
  bulletsFr?: string[];
  roleFr?: string;
  companyFr?: string;
  location?: string;
}

export interface HardSkill {
  category: string;
  categoryFr: string;
  items: string[];
}

export interface SoftSkill {
  name: string;
  nameFr: string;
}

export interface Education {
  institution: string;
  period: string;
  degree: string;
  degreeFr: string;
  bullets: string[];
  bulletsFr: string[];
}

export interface Language {
  name: string;
  nameFr: string;
  level: string;
  levelFr: string;
}

export interface ContactInfo {
  email: string;
  phone: string;
  linkedin: string;
  location: string;
}

export interface ResumeData {
  name: string;
  title: string;
  titleFr: string;
  availability: string;
  availabilityFr: string;
  profile: string;
  profileFr: string;
  contact: ContactInfo;
  experiences: Experience[];
  hardSkills: HardSkill[];
  softSkills: SoftSkill[];
  education: Education[];
  languages: Language[];
}
