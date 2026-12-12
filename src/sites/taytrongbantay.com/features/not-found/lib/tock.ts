/** Tiếng "cốc" gỗ nhỏ + rung nhẹ khi chạm (chỉ chạy ở trình duyệt, trong event handler). */
let audioContext: AudioContext | undefined;

export function tock(frequency = 520): void {
    try {
        audioContext ??= new AudioContext();
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        const t = audioContext.currentTime;
        oscillator.type = "triangle";
        oscillator.frequency.setValueAtTime(frequency, t);
        oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.55, t + 0.09);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.07, t + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        oscillator.connect(gain).connect(audioContext.destination);
        oscillator.start(t);
        oscillator.stop(t + 0.14);
    } catch {
        // Trình duyệt chặn/không hỗ trợ Web Audio: bỏ qua, chỉ là hiệu ứng phụ.
    }
    navigator.vibrate?.(8);
}
