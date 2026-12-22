import { useQuery } from "@tanstack/react-query";
import { getStaff } from "@/services/staff.service";

export const useStaff = () => useQuery({ queryKey: ["staff"], queryFn: getStaff });
