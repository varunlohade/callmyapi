// Tuned to read crisply on a white canvas (see tailwind.config.js).
export const methodColor = (method: string): string => {
  switch (method.toUpperCase()) {
    case 'GET':
      return '#1a7f37';
    case 'POST':
      return '#bf6a02';
    case 'PUT':
      return '#0a66c2';
    case 'DELETE':
      return '#c9252c';
    case 'PATCH':
      return '#7c3aed';
    case 'HEAD':
    case 'OPTIONS':
    default:
      return '#86868b';
  }
};
