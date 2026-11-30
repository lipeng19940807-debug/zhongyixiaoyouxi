import React from 'react';
import {
  Smartphone,
  Sparkles,
  Vibrate,
  Volume2,
  VolumeX,
  X,
  Compass,
  ShieldCheck,
} from 'lucide-react';
import type {NeedlingSettings} from '../engine/needleScoring';

interface H5SettingsSheetProps {
  open: boolean;
  settings: NeedlingSettings;
  onUpdate: (patch: Partial<NeedlingSettings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

interface ToggleRowProps {
  title: string;
  description: string;
  checked: boolean;
  icon: React.ReactNode;
  onToggle: () => void;
}

function ToggleRow({
  title,
  description,
  checked,
  icon,
  onToggle,
}: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="w-full min-h-[60px] flex items-center justify-between gap-4 py-3 text-left border-b border-[#4A3A2A]/10 last:border-b-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2C6B54]"
    >
      <div className="flex items-start gap-3 min-w-0">
        <span className="mt-0.5 text-[#65584B] shrink-0">{icon}</span>
        <div className="min-w-0">
          <div className="text-sm font-medium text-[#231D17]">{title}</div>
          <div className="text-xs leading-relaxed text-[#65584B] mt-0.5">
            {description}
          </div>
        </div>
      </div>

      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-150 ${
          checked ? 'bg-[#2C6B54]' : 'bg-[#D5CBB8]'
        }`}
      >
        <span
          className={`inline-block h-4.5 w-4.5 rounded-full bg-[#FDFBF7] shadow-xs transition-transform duration-150 ${
            checked ? 'translate-x-5.5' : 'translate-x-1'
          }`}
        />
      </span>
    </button>
  );
}

export function H5SettingsSheet({
  open,
  settings,
  onUpdate,
  onResetProgress,
  onClose,
}: H5SettingsSheetProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#231D17]/45 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="H5 针灸手感与兼容设置"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#FDFBF7] border border-[#4A3A2A]/15 shadow-xl overflow-hidden"
      >
        {/* Mobile drag handle visual */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D5CBB8]" />
        </div>

        <div className="flex items-center justify-between px-5 py-4 border-b border-[#4A3A2A]/12">
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#231D17]">
              H5 手感与渠道兼容设置
            </h2>
            <p className="text-xs text-[#65584B] mt-0.5">
              可实时验证 TapTap / 小红书小工具不同环境下的行针体验
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭设置"
            className="inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#65584B] hover:text-[#231D17] hover:bg-[#EDE6D8]/60 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-2 max-h-[70vh] overflow-y-auto">
          <ToggleRow
            title="手势辅助（推荐新手与旧机型）"
            description="放宽气环亮峰判定窗、缩短补法候气时长，并允许泻法用单点替代滑动。"
            checked={settings.assist}
            icon={<ShieldCheck className="w-4 h-4" />}
            onToggle={() => onUpdate({assist: !settings.assist})}
          />
          <ToggleRow
            title="名医针灸加成"
            description="模拟已研读名医针灸传记后的增益，进一步放缓节律波动，更容易稳定得气。"
            checked={settings.masterBonus}
            icon={<Sparkles className="w-4 h-4" />}
            onToggle={() => onUpdate({masterBonus: !settings.masterBonus})}
          />
          <ToggleRow
            title="选穴教学虚线提示"
            description="在铜人上以虚线轻圈标出本例核心主穴，方便对照练习辨证配穴。"
            checked={settings.showHints}
            icon={<Compass className="w-4 h-4" />}
            onToggle={() => onUpdate({showHints: !settings.showHints})}
          />
          <ToggleRow
            title="静音模式（模拟小红书无音频包）"
            description="关闭全部 Web Audio 合成音效，检验纯靠光环、文字与标尺是否依然清晰。"
            checked={settings.muted}
            icon={
              settings.muted ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )
            }
            onToggle={() => onUpdate({muted: !settings.muted})}
          />
          <ToggleRow
            title="移动端得气短震"
            description="在支持震动的手机浏览器中，按得气 / 略偏 / 候气中断输出分级触觉反馈。"
            checked={settings.haptics}
            icon={<Vibrate className="w-4 h-4" />}
            onToggle={() => onUpdate({haptics: !settings.haptics})}
          />
          <ToggleRow
            title="桌面端 390px 竖屏预览框"
            description="在宽屏电脑上模拟 iPhone 390px H5 竖屏宽度，便于实测单手布局与热区。"
            checked={settings.phonePreview}
            icon={<Smartphone className="w-4 h-4" />}
            onToggle={() => onUpdate({phonePreview: !settings.phonePreview})}
          />
        </div>

        <div className="px-5 py-4 pb-safe border-t border-[#4A3A2A]/12 bg-[#F6F2E9] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onResetProgress();
              onClose();
            }}
            className="min-h-10 px-3 py-2 text-xs font-medium text-[#943121] hover:underline cursor-pointer"
          >
            清空试玩记录
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-10 px-5 py-2 rounded-lg bg-[#2C6B54] text-sm font-medium text-[#FDFBF7] hover:bg-[#235643] transition-colors cursor-pointer"
          >
            完成
          </button>
        </div>
      </div>
    </div>
  );
}
