import { useRef, useState } from "react";
import { Linking, Text, View } from "react-native";
import { Action } from "@/src/components/ui/Action";
import { Sheet } from "@/src/components/ui/Sheet";
import { initNotifications } from "@/src/lib/notifications";
import { styles } from "../styles";
import { type } from "@/src/styles/theme";

type Props = { label: string; disabled: boolean; save?: () => Promise<void>; search: () => void };
export function BottomBar({ label, disabled, save, search }: Props) {
  const [problem, setProblem] = useState<"permission" | "save" | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const close = () => setProblem(null);
  const run = async (check = true) => {
    if (!save) return search();
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    close();
    try {
      if (check) {
        try {
          await initNotifications();
        } catch {
          setProblem("permission");
          return;
        }
      }
      await save();
    } catch {
      setProblem("save");
    } finally {
      busy.current = false;
      setPending(false);
    }
  };
  return (
    <View style={styles.bottomBar}>
      <Action label={label} disabled={disabled} onPress={() => run()} pending={pending} />
      {problem === "permission" && (
        <Sheet title="출발 알림을 켜주세요" close={close}>
          <Text style={type.body}>
            알림이 꺼져 있으면 출발 시간을 알려드릴 수 없어요. 설정에서 권한을 허용한 뒤 다시
            저장해주세요.
          </Text>
          <Action
            label="설정 열기"
            onPress={() => {
              close();
              void Linking.openSettings();
            }}
          />
          <Action label="알림 없이 저장" tone="secondary" onPress={() => run(false)} />
        </Sheet>
      )}
      {problem === "save" && (
        <Sheet title="약속을 저장하지 못했어요" close={close}>
          <Text style={type.body}>입력한 약속 정보를 확인하고 다시 시도해주세요.</Text>
          <Action label="다시 저장" onPress={() => run()} />
        </Sheet>
      )}
    </View>
  );
}
