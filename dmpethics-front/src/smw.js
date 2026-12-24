export const smwBaseUrl = (
  process.env.VUE_APP_SMW_URL || 'http://localhost:8080/smw'
).replace(/\/$/, '');

export function smwPageUrl(title) {
  return `${smwBaseUrl}/index.php/${encodeURIComponent(title)}`;
}

export function smwUploadUrl({ studyTitle, fileType, pid }) {
  const params = [
    `Files%5BStudyTitle%5D=${encodeURIComponent(studyTitle)}`,
    `Files[FileType]=${encodeURIComponent(fileType)}`,
    `Files[PID]=${encodeURIComponent(pid)}`,
  ].join('&');
  return `${smwBaseUrl}/index.php/Special:FormEdit/Upload?${params}`;
}
