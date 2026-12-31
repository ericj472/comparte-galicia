import { toast } from "sonner";

export function notifySuccess(message: string) {
  toast.success(message);
}

export function notifyError(message: string) {
  toast.error(message);
}

export function notifyInfo(message: string) {
  toast(message);
}

export function notifyRidePublished() {
  toast.success("Viaje publicado. Los pasajeros ya pueden verlo.");
}

export function notifyBookingCreated() {
  toast.success("Reserva hecha. El conductor verá tus datos.");
}

export function notifyLogin() {
  toast.success("Sesión iniciada. Tus datos quedan guardados.");
}
