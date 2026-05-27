export async function requestNotification() {
  if (!('Notification' in window)) return false

  const permission = await Notification.requestPermission()
  return permission === 'granted'
}

export function sendNotification(title: string, body: string) {
  if (Notification.permission !== 'granted') return

  new Notification(title, {
    body,
    icon: '/icon-192.png',
  })
}