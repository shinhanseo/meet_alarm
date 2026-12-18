import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { persist, createJSONStorage } from "zustand/middleware";

import {
  cancelAlarm,
  scheduleAlarmAt,
  cancelAlarms,
} from "@/src/lib/notifications";

import { calculateDepartureAt } from "@/src/utils/calculateDepartureAt";
import { Place, Route, Appointment as AppointmentType } from "@/src/types";
import { DEPARTURE_CONSTANTS } from "@/src/constants";

function departureFor(app: Appointment) {
  return calculateDepartureAt(app.meetingDate, app.meetingTime, app.selectedRoute, DEPARTURE_CONSTANTS.BUFFER_MINUTES);
}

async function scheduleReminders(app: Appointment, departure: Date, minutes: number[], ids: string[]) {
  for (const before of minutes) {
    const at = new Date(+departure - before * 60000);
    if (+at <= Date.now()) continue;
    ids.unshift(await scheduleAlarmAt(at, {
      title: `출발 ${before}분 전이에요`,
      body: `${app.destPlace?.name}까지 가려면 ${before}분 뒤에 출발해 주세요.`,
      data: { type: "BEFORE_DEPARTURE", appointmentId: app.id, minutes: before },
    }));
  }
}

type Mode = "origin" | "dest";
type DraftMode = "create" | "edit";

type UpdatePayload = {
  originPlace: Place | null;
  destPlace: Place | null;
  meetingDate: string | null;
  meetingTime: string | null;
  selectedRoute: Route | null;
  meetingTitle: string;
};

export type Appointment = AppointmentType;

export type AppointmentDraft = {
  dbId: number | null;
  mode: DraftMode;
  editingId: string | null;
  originPlace: Place | null;
  destPlace: Place | null;
  meetingDate: string | null;
  meetingTime: string | null;
  selectedRoute: Route | null;
  meetingTitle: string;
};

type PlacesState = {
  appointments: Appointment[];
  draft: AppointmentDraft | null;
  isScheduling: boolean;

  myHouse: Place | null;
  setMyHouse: (place: Place | null) => void;

  startDraft: () => void;
  resetDraft: () => void;

  setDraftPlace: (mode: Mode, place: Place) => void;
  setDraftPlaceSilent: (mode: Mode, place: Place) => void;

  setDraftMeetingDate: (date: string | null) => void;
  setDraftMeetingTime: (time: string | null) => void;

  setDraftSelectedRoute: (route: Route | null) => void;
  clearDraftSelectedRoute: () => void;

  setDraftMeetingTitle: (title: string) => void;

  saveDraft: () => string | null;

  scheduleDepartureAlarm: (id: string) => Promise<void>;
  cancelDepartureAlarm: (id: string) => Promise<void>;

  reminderMinutes: number[];
  setReminderMinutes: (minutes: number[]) => Promise<void>;
  cancelVerifyNag: (id: string) => Promise<void>;

  loadDraftFromAppointment: (id: string) => void;
  updateAppointment: (id: string, data: UpdatePayload) => Promise<string>;

  deleteAppointment: (id: string) => Promise<void>;

  setDbId: (localId: string, dbId: number) => void;

  setCameraVerified: (id: string, verified: boolean) => void;

  resetAll: () => Promise<void>;
};

const todayYMD = () => new Date().toISOString().slice(0, 10);

const makeNewId = () => {
  // @ts-ignore
  if (typeof crypto !== "undefined" && crypto?.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const emptyDraft = (): AppointmentDraft => ({
  dbId: null,
  mode: "create",
  editingId: null,
  originPlace: null,
  destPlace: null,
  meetingDate: todayYMD(),
  meetingTime: null,
  selectedRoute: null,
  meetingTitle: "",
});

export const usePlacesStore = create<PlacesState>()(
  persist(
    (set, get) => {
      const internalCancelDeparture = async (id: string) => {
        const app = get().appointments.find((a) => a.id === id);
        const ids = app?.scheduledDepartureNotifId ?? [];
        if (ids.length === 0) return;

        await Promise.all(
          ids.map(async (nid) => {
            try {
              await cancelAlarm(nid);
            } catch { }
          })
        );
      };

      const internalCancelVerifyNag = async (id: string) => {
        const app = get().appointments.find((a) => a.id === id);
        const ids = app?.scheduledVerifyNagNotifId ?? [];
        if (ids.length === 0) return;

        await cancelAlarms(ids);
      };

      const internalCancelAll = async (id: string) => {
        await Promise.all([internalCancelDeparture(id), internalCancelVerifyNag(id)]);
      };

      // ---------------------------
      // store
      // ---------------------------
      return {
        appointments: [],
        draft: null,
        isScheduling: false,

        myHouse: null,
        setMyHouse: (place) =>
          set({
            myHouse: place ? { ...place, name: "우리집" } : null,
          }),

        startDraft: () => set({ draft: { ...emptyDraft(), mode: "create", editingId: null } }),
        resetDraft: () => set({ draft: null }),

        setDraftPlace: (mode, place) =>
          set((s) => {
            if (!s.draft) return s;
            return {
              draft: {
                ...s.draft,
                originPlace: mode === "origin" ? place : s.draft.originPlace,
                destPlace: mode === "dest" ? place : s.draft.destPlace,
                selectedRoute: null,
              },
            };
          }),

        setDraftPlaceSilent: (mode, place) =>
          set((s) => {
            if (!s.draft) return s;
            return {
              draft: {
                ...s.draft,
                originPlace: mode === "origin" ? place : s.draft.originPlace,
                destPlace: mode === "dest" ? place : s.draft.destPlace,
                selectedRoute: null,
              },
            };
          }),

        setDraftMeetingDate: (date) =>
          set((s) => {
            if (!s.draft) return s;
            return {
              draft: {
                ...s.draft,
                meetingDate: date,
                selectedRoute: null,
              },
            };
          }),

        setDraftMeetingTime: (time) =>
          set((s) => {
            if (!s.draft) return s;
            return {
              draft: {
                ...s.draft,
                meetingTime: time,
                selectedRoute: null,
              },
            };
          }),

        setDraftSelectedRoute: (route) =>
          set((s) => {
            if (!s.draft) return s;
            return { draft: { ...s.draft, selectedRoute: route } };
          }),

        clearDraftSelectedRoute: () =>
          set((s) => {
            if (!s.draft) return s;
            return { draft: { ...s.draft, selectedRoute: null } };
          }),

        setDraftMeetingTitle: (title) =>
          set((s) => {
            if (!s.draft) return s;
            return { draft: { ...s.draft, meetingTitle: title } };
          }),

        saveDraft: () => {
          const { draft } = get();
          if (!draft) return null;

          const id = makeNewId();

          const app: Appointment = {
            id,
            dbId: null,
            originPlace: draft.originPlace,
            destPlace: draft.destPlace,
            meetingDate: draft.meetingDate,
            meetingTime: draft.meetingTime,
            selectedRoute: draft.selectedRoute,
            isConfirmed: true,
            scheduledDepartureNotifId: [],
            meetingTitle: draft.meetingTitle.trim(),
            isCameraVerified: false,
            scheduledVerifyNagNotifId: [],
          };

          set((s) => ({
            appointments: [...s.appointments, app],
            draft: null,
          }));

          return id;
        },

        // ---------------------------
        reminderMinutes: [10],
        setReminderMinutes: async (minutes) => {
          const { reminderMinutes, appointments, isScheduling } = get();
          if (isScheduling) throw new Error("알림 예약 중");
          const next = [...new Set(minutes)].sort((a, b) => b - a);
          if (next.join() === reminderMinutes.join()) return;
          set({ isScheduling: true });
          const replacements = new Map<Appointment, string[]>();
          const staged: string[] = [];
          try {
            for (const app of appointments) {
              const departure = departureFor(app);
              if (!departure || +departure <= Date.now() || app.isCameraVerified ||
                  !app.scheduledDepartureNotifId?.length) continue;
              const ids: string[] = [];
              replacements.set(app, ids);
              await scheduleReminders(app, departure, next, ids);
            }
            // 기존 저장 형식에서 마지막 ID는 출발 정각 알림이다.
            const obsolete: string[] = [];
            set((state) => ({
              reminderMinutes: next,
              appointments: state.appointments.map((app) => {
                const ids = replacements.get(app);
                if (!ids) return app;
                replacements.delete(app);
                obsolete.push(...app.scheduledDepartureNotifId.slice(0, -1));
                return { ...app, scheduledDepartureNotifId: [...ids, ...app.scheduledDepartureNotifId.slice(-1)] };
              }),
            }));
            await cancelAlarms(obsolete);
          } finally {
            for (const ids of replacements.values()) staged.push(...ids);
            await cancelAlarms(staged);
            set({ isScheduling: false });
          }
        },

        scheduleDepartureAlarm: async (id) => {
          const app = get().appointments.find((a) => a.id === id);
          if (!app?.destPlace || app.isCameraVerified) return;
          const departure = departureFor(app);
          if (!departure || +departure <= Date.now()) return;

          const ids: string[] = [];
          const nags: string[] = [];
          set({ isScheduling: true });
          try {
            const time = departure.toLocaleTimeString("ko-KR", {
              hour: "2-digit", minute: "2-digit", hour12: false,
            });
            ids.push(await scheduleAlarmAt(departure, {
              title: "지금 출발!",
              body: `${app.destPlace.name}에 늦지 않으려면 지금 출발해야 해요! (${time})`,
              data: { type: "DEPARTURE", appointmentId: id },
            }));
            const end = +departure + DEPARTURE_CONSTANTS.CAMERA_WINDOW_LATE_MINUTES * 60000;
            for (let t = +departure + 30000; t < end; t += 60000) {
              if (t <= Date.now()) continue;
              nags.push(await scheduleAlarmAt(new Date(t), {
                title: "아직 인증을 안 했어요!",
                body: "신발 사진을 찍어주세요.",
                data: { type: "VERIFY_NAG", appointmentId: id },
              }));
            }
            await scheduleReminders(app, departure, get().reminderMinutes, ids);
          } finally {
            if (get().appointments.includes(app) && ids.length) {
              set((state) => ({
                appointments: state.appointments.map((a) => a === app
                  ? { ...a, scheduledDepartureNotifId: ids, scheduledVerifyNagNotifId: nags }
                  : a),
              }));
              await cancelAlarms([...(app.scheduledDepartureNotifId ?? []), ...(app.scheduledVerifyNagNotifId ?? [])]);
            } else {
              await cancelAlarms([...ids, ...nags]);
            }
            set({ isScheduling: false });
          }
        },

        cancelDepartureAlarm: async (id) => {
          await internalCancelDeparture(id);
          set((s) => ({
            appointments: s.appointments.map((a) =>
              a.id === id ? { ...a, scheduledDepartureNotifId: [] } : a
            ),
          }));
        },

        // ---------------------------
        // verify nag (1분마다) 예약/취소
        // ---------------------------
        cancelVerifyNag: async (id) => {
          await internalCancelVerifyNag(id);

          set((s) => ({
            appointments: s.appointments.map((a) =>
              a.id === id ? { ...a, scheduledVerifyNagNotifId: [] } : a
            ),
          }));
        },

        setCameraVerified: (id, verified) =>
          set((s) => ({
            appointments: s.appointments.map((a) =>
              a.id === id ? { ...a, isCameraVerified: verified } : a
            ),
          })),

        resetAll: async () => {
          const apps = get().appointments;

          await Promise.all(
            apps.map(async (a) => {
              try {
                await cancelAlarms(a.scheduledDepartureNotifId ?? []);
              } catch { }
              try {
                await cancelAlarms(a.scheduledVerifyNagNotifId ?? []);
              } catch { }
            })
          );

          set({ appointments: [], draft: null });
        },

        deleteAppointment: async (id) => {
          await internalCancelAll(id);
          set((s) => ({
            appointments: s.appointments.filter((a) => a.id !== id),
          }));
        },

        loadDraftFromAppointment: (id) =>
          set((s) => {
            const app = s.appointments.find((a) => a.id === id);
            if (!app) return s;

            return {
              draft: {
                mode: "edit",
                editingId: id,
                dbId: app.dbId,
                originPlace: app.originPlace,
                destPlace: app.destPlace,
                meetingDate: app.meetingDate,
                meetingTime: app.meetingTime,
                selectedRoute: app.selectedRoute,
                meetingTitle: app.meetingTitle ?? "",
              },
            };
          }),


        setDbId: (localId, dbId) =>
          set((s) => ({
            appointments: s.appointments.map((a) =>
              a.id === localId ? { ...a, dbId } : a
            ),
          })),

        updateAppointment: async (id, data) => {
          await internalCancelAll(id);

          set((s) => ({
            appointments: s.appointments.map((a) =>
              a.id === id
                ? {
                  ...a,
                  originPlace: data.originPlace,
                  destPlace: data.destPlace,
                  meetingDate: data.meetingDate,
                  meetingTime: data.meetingTime,
                  selectedRoute: data.selectedRoute,
                  meetingTitle: data.meetingTitle.trim(),

                  scheduledDepartureNotifId: [],
                  isConfirmed: true,

                  isCameraVerified: false,
                  scheduledVerifyNagNotifId: [],
                }
                : a
            ),
          }));

          get().resetDraft();
          return id;
        },
      };
    },
    {
      name: "places-store-v7",
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => (state) => {
        // 구버전은 출발 30초 후부터 1분 간격으로 10개를 순서대로 저장했다.
        for (const app of state?.appointments ?? []) {
          const nags = app.scheduledVerifyNagNotifId ?? [];
          const stale = app.isCameraVerified
            ? [...nags, ...(app.scheduledDepartureNotifId ?? [])]
            : nags.slice(DEPARTURE_CONSTANTS.CAMERA_WINDOW_LATE_MINUTES);
          if (stale.length) void cancelAlarms(stale);
        }
      },
      partialize: (s) => ({
        reminderMinutes: s.reminderMinutes,
        appointments: s.appointments,
        myHouse: s.myHouse,
      }),
    }
  )
);
