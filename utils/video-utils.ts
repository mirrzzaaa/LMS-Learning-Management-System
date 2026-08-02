export function getEmbedUrl(url: string) {
  if (!url) return "";

  // YouTube Logic
  if (url.includes("youtube.com") || url.includes("youtu.be")) {
    const regExp =
      /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11
      ? `https://www.youtube.com/embed/${match[2]}`
      : url;
  }

  // Google Drive Logic
  if (url.includes("drive.google.com")) {
    return url
      .replace("/view", "/preview")
      .replace("file/d/", "file/d/")
      .replace("?usp=sharing", "");
  }

  return url;
}