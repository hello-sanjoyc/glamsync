import { toast as _toast } from "react-toastify";

export const toast = {
  success: (msg: string) => _toast.success(msg),
  error: (msg: string) => _toast.error(msg),
  info: (msg: string) => _toast.info(msg),
};
