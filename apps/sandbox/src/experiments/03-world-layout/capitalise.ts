/** How a breadcrumb chip reads: "fundamental" becomes "Fundamental"; a version name such as "v1" is left as it is. (The foundation shows the names it is given.) */
export const capitalise = (name: string): string => (/^v\d/i.test(name) ? name : name.charAt(0).toUpperCase() + name.slice(1));
