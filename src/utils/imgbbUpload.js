const IMGBB_UPLOAD_URL = 'https://api.imgbb.com/1/upload';

function getErrorMessage(error, fallbackMessage) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallbackMessage;
}

export async function uploadImageToImgbb(file, options = {}) {
  if (!file) {
    throw new Error('업로드할 이미지 파일이 필요합니다.');
  }

  const apiKey = options.apiKey ?? import.meta.env.VITE_IMGBB_API_KEY ?? '';
  if (!apiKey) {
    throw new Error('VITE_IMGBB_API_KEY가 설정되지 않았습니다.');
  }

  const formData = new FormData();
  formData.append('image', file);

  if (options.name) {
    formData.append('name', options.name);
  }

  try {
    const response = await fetch(`${IMGBB_UPLOAD_URL}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      body: formData,
    });

    const payload = await response.json().catch(() => null);

    if (!response.ok || !payload?.success) {
      const errorMessage = payload?.error?.message || payload?.error || 'imgbb 업로드에 실패했습니다.';
      throw new Error(errorMessage);
    }

    const data = payload.data ?? {};

    return {
      url: data.url ?? '',
      displayUrl: data.display_url ?? data.url ?? '',
      thumbUrl: data.thumb?.url ?? data.thumb_url ?? data.display_url ?? data.url ?? '',
      mediumUrl: data.medium?.url ?? data.medium?.display_url ?? data.display_url ?? data.url ?? '',
      deleteUrl: data.delete_url ?? '',
      id: data.id ?? '',
      title: data.title ?? options.name ?? file.name ?? '',
    };
  } catch (error) {
    throw new Error(getErrorMessage(error, 'imgbb 업로드 중 문제가 발생했습니다.'));
  }
}
