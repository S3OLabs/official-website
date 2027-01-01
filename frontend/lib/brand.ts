export const BRAND_SLOGAN = 'Strategy to Software. Solution to Outcome';
/* What the name stands for, as written on the logo: three S's that lead to an O. */
export const BRAND_FORMULA = { inputs: ['Strategy', 'Software', 'Solutions'], result: 'Outcomes' } as const;

/* What each word in the name means in practice. Shown on the about page. */
export const BRAND_STORY = [
  { word: 'Strategy', text: 'We start by understanding the operation: what the team does each day, where the time goes and what should change first.' },
  { word: 'Software', text: 'We design and build the systems ourselves, shaped around the way you already work.' },
  { word: 'Solutions', text: 'Software is one part. We also plan the infrastructure, the process and the hardware around it, so the whole thing works.' },
  { word: 'Outcomes', text: 'The reason for the other three: less manual work, numbers you can trust and a team with time for decisions.' },
] as const;
