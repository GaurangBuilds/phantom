'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Mic, Headphones, Video, Monitor, Volume2, SlidersHorizontal, X, Check } from 'lucide-react';
import { useVoiceStore, useUIStore } from '@/store';
import { cn } from '@/utils/cn';
import { Tooltip } from '@/components/ui/Tooltip';

interface VoiceSettingsProps {
  onClose: () => void;
}

export function VoiceSettings({ onClose }: VoiceSettingsProps) {
  const {
    inputVolume,
    outputVolume,
    selectedInputDevice,
    selectedOutputDevice,
    selectedVideoDevice,
    setSelectedInputDevice,
    setSelectedOutputDevice,
    setSelectedVideoDevice,
    setInputVolume,
    setOutputVolume,
    audioInputs,
    audioOutputs,
    videoInputs,
  } = useVoiceStore();
  const { setRightSidebarOpen } = useUIStore();
  const [activeTab, setActiveTab] = useState<'voice' | 'video' | 'advanced'>('voice');

  useEffect(() => {
    setRightSidebarOpen(true);
  }, [setRightSidebarOpen]);

  return (
    <motion.div
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 50 }}
      className="fixed inset-y-0 right-0 z-50 w-96 bg-[var(--bg-base)] border-l border-[var(--border-subtle)] flex flex-col"
      role="dialog"
      aria-label="Voice Settings"
    >
      <div className="flex items-center justify-between h-14 px-4 border-b border-[var(--border-subtle)]">
        <h2 className="font-semibold text-[var(--text-primary)]">Voice Settings</h2>
        <button
          className="p-2 rounded-lg hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          onClick={onClose}
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex border-b border-[var(--border-subtle)] px-2">
        {['voice', 'video', 'advanced'].map((tab) => (
          <button
            key={tab}
            className={cn(
              'flex-1 py-2.5 px-3 text-sm font-medium rounded-t-lg transition-colors',
              'border-b-2 border-transparent',
              activeTab === tab
                ? 'text-[var(--accent-primary)] border-[var(--accent-primary)] bg-[var(--accent-primary-dim)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]'
            )}
            onClick={() => setActiveTab(tab as any)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {activeTab === 'voice' && (
          <VoiceSettingsTab
            inputVolume={inputVolume}
            outputVolume={outputVolume}
            selectedInputDevice={selectedInputDevice}
            selectedOutputDevice={selectedOutputDevice}
            audioInputs={audioInputs}
            audioOutputs={audioOutputs}
            onInputVolumeChange={setInputVolume}
            onOutputVolumeChange={setOutputVolume}
            onInputDeviceChange={setSelectedInputDevice}
            onOutputDeviceChange={setSelectedOutputDevice}
          />
        )}

        {activeTab === 'video' && (
          <VideoSettingsTab
            selectedVideoDevice={selectedVideoDevice}
            videoInputs={videoInputs}
            onVideoDeviceChange={setSelectedVideoDevice}
          />
        )}

        {activeTab === 'advanced' && (
          <AdvancedSettingsTab />
        )}
      </div>
    </motion.div>
  );
}

function VoiceSettingsTab({
  inputVolume,
  outputVolume,
  selectedInputDevice,
  selectedOutputDevice,
  audioInputs,
  audioOutputs,
  onInputVolumeChange,
  onOutputVolumeChange,
  onInputDeviceChange,
  onOutputDeviceChange,
}: any) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
          <Mic className="w-4 h-4 text-[var(--accent-primary)]" />
          Input Device
        </h3>
        <select
          value={selectedInputDevice || 'default'}
          onChange={(e) => onInputDeviceChange(e.target.value || null)}
          className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] focus:border-[var(--border-focus)] focus:outline-none"
        >
          <option value="default">Default - {audioInputs[0]?.label || 'Default Device'}</option>
          {audioInputs.map((device: any) => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `Microphone ${audioInputs.indexOf(device) + 1}`}
            </option>
          ))}
        </select>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
          <Headphones className="w-4 h-4 text-[var(--accent-primary)]" />
          Output Device
        </h3>
        <select
          value={selectedOutputDevice || 'default'}
          onChange={(e) => onOutputDeviceChange(e.target.value || null)}
          className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] focus:border-[var(--border-focus)] focus:outline-none"
        >
          <option value="default">Default - {audioOutputs[0]?.label || 'Default Device'}</option>
          {audioOutputs.map((device: any) => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `Speaker ${audioOutputs.indexOf(device) + 1}`}
            </option>
          ))}
        </select>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
            Input Volume
          </h3>
          <span className="text-sm text-[var(--text-muted)]">{Math.round(inputVolume * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={inputVolume}
          onChange={(e) => onInputVolumeChange(Number(e.target.value))}
          className="w-full h-2 bg-[var(--bg-elevated)] rounded-lg appearance-none accent-[var(--accent-primary)]"
        />
        <div className="flex justify-between text-xs text-[var(--text-muted)] mt-1">
          <span>Quiet</span>
          <span>Loud</span>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[var(--accent-primary)]" />
            Output Volume
          </h3>
          <span className="text-sm text-[var(--text-muted)]">{Math.round(outputVolume * 100)}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={outputVolume}
          onChange={(e) => onOutputVolumeChange(Number(e.target.value))}
          className="w-full h-2 bg-[var(--bg-elevated)] rounded-lg appearance-none accent-[var(--accent-primary)]"
        />
        <div className="flex justify-between text-xs text-[var(--text-muted)] mt-1">
          <span>Quiet</span>
          <span>Loud</span>
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[var(--accent-primary)]" />
          Voice Processing
        </h3>
        <div className="space-y-3">
          <SettingToggle label="Noise Suppression" description="Remove background noise" defaultChecked />
          <SettingToggle label="Echo Cancellation" description="Remove echo from audio" defaultChecked />
          <SettingToggle label="Auto Gain Control" description="Automatically adjust microphone gain" defaultChecked />
          <SettingToggle label="Voice Activity Detection" description="Automatically detect when you're speaking" defaultChecked />
        </div>
      </div>
    </div>
  );
}

function VideoSettingsTab({
  selectedVideoDevice,
  videoInputs,
  onVideoDeviceChange,
}: any) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
          <Video className="w-4 h-4 text-[var(--accent-primary)]" />
          Camera
        </h3>
        <select
          value={selectedVideoDevice || 'default'}
          onChange={(e) => onVideoDeviceChange(e.target.value || null)}
          className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] focus:border-[var(--border-focus)] focus:outline-none"
        >
          <option value="default">Default - {videoInputs[0]?.label || 'Default Camera'}</option>
          {videoInputs.map((device: any) => (
            <option key={device.deviceId} value={device.deviceId}>
              {device.label || `Camera ${videoInputs.indexOf(device) + 1}`}
            </option>
          ))}
        </select>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[var(--accent-primary)]" />
          Video Quality
        </h3>
        <div className="space-y-3">
          <SettingSelect
            label="Resolution"
            options={[
              { value: '720', label: '720p (HD)' },
              { value: '1080', label: '1080p (Full HD)' },
            ]}
            defaultValue="720"
          />
          <SettingSelect
            label="Frame Rate"
            options={[
              { value: '30', label: '30 FPS' },
              { value: '60', label: '60 FPS' },
            ]}
            defaultValue="30"
          />
          <SettingToggle label="Hardware Acceleration" description="Use GPU for video encoding" defaultChecked />
        </div>
      </div>
    </div>
  );
}

function AdvancedSettingsTab() {
  return (
    <div className="space-y-6">
      <div className="border-t border-[var(--border-subtle)] pt-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-[var(--accent-primary)]" />
          Advanced
        </h3>
        <div className="space-y-3">
          <SettingToggle label="Automatic Input Sensitivity" description="Automatically determine input sensitivity" defaultChecked />
          <SettingSelect
            label="Input Sensitivity"
            options={[
              { value: 'auto', label: 'Automatic' },
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
            ]}
            defaultValue="auto"
          />
          <SettingToggle label="Attenuate Other Apps" description="Lower volume of other apps when speaking" />
          <SettingToggle label="Priority Speaker" description="Your voice is prioritized in voice channels" />
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
          <Monitor className="w-4 h-4 text-[var(--accent-primary)]" />
          Screen Share
        </h3>
        <div className="space-y-3">
          <SettingSelect
            label="Screen Share Quality"
            options={[
              { value: '720', label: '720p 30 FPS' },
              { value: '1080', label: '1080p 30 FPS' },
              { value: '1080-60', label: '1080p 60 FPS' },
            ]}
            defaultValue="720"
          />
          <SettingToggle label="Include System Audio" description="Share audio from your computer" defaultChecked />
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] pt-4">
        <button className="w-full px-4 py-2.5 bg-[var(--danger)]/20 text-[var(--danger)] rounded-lg hover:bg-[var(--danger)]/30 transition-colors font-medium">
          Reset Voice Settings
        </button>
      </div>
    </div>
  );
}

function SettingToggle({ label, description, defaultChecked = false }: { label: string; description: string; defaultChecked?: boolean }) {
  const [checked, setChecked] = useState(defaultChecked);
  return (
    <label className="flex items-center justify-between cursor-pointer">
      <div>
        <p className="text-sm font-medium text-[var(--text-primary)]">{label}</p>
        <p className="text-xs text-[var(--text-muted)]">{description}</p>
      </div>
      <button
        type="button"
        className={cn(
          'relative w-11 h-6 rounded-full transition-colors',
          checked ? 'bg-[var(--accent-primary)]' : 'bg-[var(--bg-hover)]'
        )}
        onClick={() => setChecked(!checked)}
        aria-pressed={checked}
      >
        <span className={cn(
          'absolute top-0.5 w-5 h-5 rounded-full bg-white shadow-md transition-transform',
          checked ? 'translate-x-5' : 'translate-x-0.5'
        )} />
      </button>
    </label>
  );
}

function SettingSelect({ label, options, defaultValue }: { label: string; options: { value: string; label: string }[]; defaultValue: string }) {
  const [value, setValue] = useState(defaultValue);
  return (
    <div>
      <label className="block text-sm font-medium text-[var(--text-primary)] mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-full px-3 py-2 bg-[var(--bg-elevated)] border border-[var(--border-default)] rounded-lg text-[var(--text-primary)] focus:border-[var(--border-focus)] focus:outline-none"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}

