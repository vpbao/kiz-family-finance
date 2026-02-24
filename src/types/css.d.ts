// Type declarations for CSS side-effect imports
// Tells TypeScript that importing .css files is valid
declare module "*.css" {
  const content: Record<string, string>;
  export default content;
}
