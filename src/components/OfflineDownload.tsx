import { useRef, useState } from "react";
import {
  clearOfflinePack,
  downloadOfflinePack,
  offlineSupported,
  readOfflineStatus,
  type OfflineProgress,
} from "../app/offline";
import { useI18n } from "../locales";

const TEXT = {
  zh: {
    title: "离线下载",
    hint: "下载全部战役（含太阳王与甄嬛传）的美术与音乐，之后无需联网也能游玩。",
    download: "下载离线包",
    update: "更新离线包",
    remove: "删除离线包",
    cancel: "取消",
    none: "尚未下载",
    ready: "已下载，可离线游玩",
    outdated: "离线包不是最新版本，建议更新",
    busy: "下载中",
    failed: "下载失败，请检查网络后重试",
    unsupported: "当前环境（开发模式或浏览器不支持）无法使用离线下载",
  },
  en: {
    title: "Offline download",
    hint: "Download art and music for every campaign (Sun King and Zhen Huan) so the game works without a connection.",
    download: "Download offline pack",
    update: "Update offline pack",
    remove: "Remove offline pack",
    cancel: "Cancel",
    none: "Not downloaded",
    ready: "Downloaded; playable offline",
    outdated: "Offline pack is out of date; update recommended",
    busy: "Downloading",
    failed: "Download failed. Check your connection and retry",
    unsupported: "Offline download is unavailable here (dev mode or unsupported browser)",
  },
  fr: {
    title: "Téléchargement hors ligne",
    hint: "Télécharge les images et la musique de toutes les campagnes pour jouer sans connexion.",
    download: "Télécharger le pack hors ligne",
    update: "Mettre à jour le pack",
    remove: "Supprimer le pack",
    cancel: "Annuler",
    none: "Non téléchargé",
    ready: "Téléchargé ; jouable hors ligne",
    outdated: "Pack obsolète ; mise à jour conseillée",
    busy: "Téléchargement",
    failed: "Échec du téléchargement. Vérifiez la connexion",
    unsupported: "Indisponible ici (mode dev ou navigateur non pris en charge)",
  },
} as const;

type Props = { className?: string; labelClassName?: string; buttonClassName?: string; mutedClassName?: string };

/** Start-menu block: downloads every asset of every campaign for offline play. */
export function OfflineDownload({ className, labelClassName, buttonClassName, mutedClassName }: Props) {
  const { locale } = useI18n();
  const s = TEXT[(locale as keyof typeof TEXT) in TEXT ? (locale as keyof typeof TEXT) : "en"];
  const [status, setStatus] = useState(readOfflineStatus);
  const [progress, setProgress] = useState<OfflineProgress | null>(null);
  const [failed, setFailed] = useState(false);
  const abort = useRef<AbortController | null>(null);

  const start = async () => {
    const ctl = new AbortController();
    abort.current = ctl;
    setFailed(false);
    setProgress({ done: 0, total: 0, bytes: 0 });
    try {
      await downloadOfflinePack(setProgress, ctl.signal);
    } catch {
      if (!ctl.signal.aborted) setFailed(true);
    }
    abort.current = null;
    setProgress(null);
    setStatus(readOfflineStatus());
  };

  const remove = async () => {
    await clearOfflinePack();
    setStatus(readOfflineStatus());
  };

  const mb = (n: number) => (n / 1048576).toFixed(1);
  return (
    <div className={className}>
      <span className={labelClassName}>{s.title}</span>
      <p className={mutedClassName}>{s.hint}</p>
      {!offlineSupported() ? (
        <p className={mutedClassName}>{s.unsupported}</p>
      ) : (
        <>
          <p className={mutedClassName} role="status">
            {progress
              ? `${s.busy} ${progress.done}/${progress.total || "…"}（${mb(progress.bytes)} MB）`
              : failed
                ? s.failed
                : s[status === "ready" ? "ready" : status === "outdated" ? "outdated" : "none"]}
          </p>
          {progress ? (
            <>
              <progress value={progress.done} max={progress.total || 1} style={{ width: "100%" }} />
              <button type="button" className={buttonClassName} onClick={() => abort.current?.abort()}>
                {s.cancel}
              </button>
            </>
          ) : (
            <>
              <button type="button" className={buttonClassName} onClick={start}>
                {status === "none" ? s.download : s.update}
              </button>
              {status !== "none" ? (
                <button type="button" className={buttonClassName} onClick={remove}>
                  {s.remove}
                </button>
              ) : null}
            </>
          )}
        </>
      )}
    </div>
  );
}
