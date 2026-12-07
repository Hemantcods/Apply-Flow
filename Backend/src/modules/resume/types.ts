export interface ApplicationHighlight {
  highlights: string[];

  resumeEnhancements: {
    summary: string;

    skills: {
      [key: string]: string;
    };

    project_bullets: {
      [projectName: string]: string[];
    };
  };
}