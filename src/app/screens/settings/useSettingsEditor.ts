import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useSettings, useUpdateSettings } from "@/lib/hooks";

/** Loads the settings into an editable copy and saves the whole object, like the website. */
export function useSettingsEditor() {
  const { toast } = useToast();
  const { data, isLoading } = useSettings();
  const update = useUpdateSettings();
  const [draft, setDraft] = useState<any>(null);

  useEffect(() => {
    if (data && !draft) setDraft(data);
  }, [data, draft]);

  const save = async (): Promise<boolean> => {
    try {
      await update.mutateAsync(draft);
      toast({ title: "Success", description: "Settings saved successfully" });
      return true;
    } catch (error: any) {
      toast({ title: "Error", description: error?.message || "Failed to save settings", variant: "destructive" });
      return false;
    }
  };

  return { draft, setDraft, isLoading: isLoading || (!!data && !draft), saving: update.isPending, save };
}
