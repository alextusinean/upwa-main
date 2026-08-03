export async function getMediaDevices() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices)
    return [];

  const devices = await navigator.mediaDevices.enumerateDevices();
  const backDevices = [];
  for (const device of devices.filter(d => d instanceof InputDeviceInfo)) {
    if (device.getCapabilities().facingMode?.includes('environment'))
      backDevices.push(device);
  }

  return backDevices.reverse();
}

export async function getDeviceIdToUse(preferredDeviceId: string | null) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia)
    return null;

  const mediaDevices = await getMediaDevices();
  if (mediaDevices.length == 0)
    return null;

  if (!preferredDeviceId || !mediaDevices.find(d => d.deviceId == preferredDeviceId))
    preferredDeviceId = mediaDevices[0].deviceId;

  return preferredDeviceId;
}
