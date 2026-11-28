import math
import struct
import wave
import os

SAMPLE_RATE = 44100
DURATION = 30.5  # seconds
TOTAL_SAMPLES = int(SAMPLE_RATE * DURATION)

def generate_full_audio(out_path):
    # Generates a gentle, warm, joyful lo-fi ambient track (30s)
    # Chord progression: Fmaj7 (F3, A3, C4, E4) -> G6 (G3, B3, D4, E4) -> Em7 (E3, G3, B3, D4) -> Am7 (A3, C4, E4, G4)
    # 4 beats per bar, 80 BPM -> 1 beat = 60 / 80 = 0.75s, 1 bar = 3.0s
    BPM = 80.0
    BEAT_SEC = 60.0 / BPM
    BAR_SEC = BEAT_SEC * 4.0

    chords = [
        # Fmaj7
        [174.61, 220.00, 261.63, 329.63],
        # G6
        [196.00, 246.94, 293.66, 329.63],
        # Em7
        [164.81, 196.00, 246.94, 293.66],
        # Am7
        [220.00, 261.63, 329.63, 392.00],
    ]

    bass_notes = [87.31, 98.00, 82.41, 110.00]  # F2, G2, E2, A2

    # Melodic motif notes (soft music box / marimba / rhodes top line)
    # Pentatonic joyful notes: C5, D5, E5, G5, A5
    melody_pattern = [
        (0.0, 523.25, 0.4), (0.75, 659.25, 0.35), (1.5, 783.99, 0.5), (2.25, 659.25, 0.3),
        (3.0, 587.33, 0.4), (3.75, 523.25, 0.35), (4.5, 659.25, 0.5), (5.25, 783.99, 0.3),
        (6.0, 659.25, 0.4), (6.75, 587.33, 0.35), (7.5, 523.25, 0.5), (8.25, 440.00, 0.3),
        (9.0, 523.25, 0.5), (9.75, 587.33, 0.35), (10.5, 659.25, 0.7), (11.25, 783.99, 0.4),
    ]

    left_channel = [0.0] * TOTAL_SAMPLES
    right_channel = [0.0] * TOTAL_SAMPLES

    # 1. Soft vinyl / tape warmth texture (pseudo-random gentle hiss)
    import random
    random.seed(42)
    for i in range(TOTAL_SAMPLES):
        t = i / SAMPLE_RATE
        noise = (random.random() * 2.0 - 1.0) * 0.008
        # Gentle crackle occasionally
        if random.random() < 0.0003:
            noise += (random.random() * 2.0 - 1.0) * 0.04
        left_channel[i] += noise
        right_channel[i] += noise

    # 2. Electric Piano / Warm Chords
    for chord_idx in range(int(DURATION / BAR_SEC) + 1):
        bar_start_t = chord_idx * BAR_SEC
        cur_chord = chords[chord_idx % len(chords)]
        cur_bass = bass_notes[chord_idx % len(bass_notes)]

        # Bass note
        bass_start_sample = int(bar_start_t * SAMPLE_RATE)
        bass_dur_samples = int(BAR_SEC * 0.95 * SAMPLE_RATE)
        for s in range(bass_dur_samples):
            idx = bass_start_sample + s
            if idx >= TOTAL_SAMPLES:
                break
            t = s / SAMPLE_RATE
            # Sine bass with smooth attack & exponential decay
            env = math.exp(-t * 0.6) * min(1.0, t * 15.0)
            val = math.sin(2.0 * math.pi * cur_bass * t) * 0.18 * env
            left_channel[idx] += val
            right_channel[idx] += val

        # Chord voicing (Rhodes-like warmth: fundamental + soft 2nd harmonic)
        for freq in cur_chord:
            for s in range(bass_dur_samples):
                idx = bass_start_sample + s
                if idx >= TOTAL_SAMPLES:
                    break
                t = s / SAMPLE_RATE
                env = math.exp(-t * 0.8) * min(1.0, t * 25.0)
                # Tremolo (stereo panning)
                pan_l = 0.5 + 0.3 * math.sin(2.0 * math.pi * 1.5 * t)
                pan_r = 1.0 - pan_l
                rhodes = (math.sin(2.0 * math.pi * freq * t) * 0.6 +
                          math.sin(2.0 * math.pi * freq * 2.0 * t) * 0.15) * 0.09 * env
                left_channel[idx] += rhodes * pan_l
                right_channel[idx] += rhodes * pan_r

    # 3. Soft Joyful Melody Chimes (Music Box / Pluck)
    loop_dur = 12.0  # 4 bars loop
    for loop in range(int(DURATION / loop_dur) + 1):
        loop_offset = loop * loop_dur
        for (m_t, m_freq, m_dur) in melody_pattern:
            note_t = loop_offset + m_t
            if note_t > DURATION - 1.0:
                continue
            start_s = int(note_t * SAMPLE_RATE)
            dur_s = int(m_dur * 2.5 * SAMPLE_RATE)
            for s in range(dur_s):
                idx = start_s + s
                if idx >= TOTAL_SAMPLES:
                    break
                t = s / SAMPLE_RATE
                # Pluck envelope
                env = math.exp(-t * 4.0) * min(1.0, t * 80.0)
                val = (math.sin(2.0 * math.pi * m_freq * t) +
                       0.3 * math.sin(2.0 * math.pi * m_freq * 2.0 * t)) * 0.08 * env
                left_channel[idx] += val * 0.7
                right_channel[idx] += val * 0.9

    # 4. Soft Percussion (Gentle Kick on 1 & 3, Soft Rimshot/Snap on 2 & 4)
    # Starts at second 3 (frame 90) when the sat set tempo picks up!
    for beat in range(int(DURATION / BEAT_SEC)):
        beat_t = beat * BEAT_SEC
        if beat_t < 2.5:
            continue
        beat_in_bar = beat % 4
        start_s = int(beat_t * SAMPLE_RATE)

        if beat_in_bar in (0, 2):
            # Soft acoustic kick (pitch drop 110Hz -> 45Hz)
            dur_s = int(0.25 * SAMPLE_RATE)
            for s in range(dur_s):
                idx = start_s + s
                if idx >= TOTAL_SAMPLES:
                    break
                t = s / SAMPLE_RATE
                freq = 45.0 + 75.0 * math.exp(-t * 28.0)
                env = math.exp(-t * 14.0)
                k_val = math.sin(2.0 * math.pi * freq * t) * 0.22 * env
                left_channel[idx] += k_val
                right_channel[idx] += k_val

        if beat_in_bar in (1, 3):
            # Soft rimshot / finger snap (high pitch pop + soft filtered noise)
            dur_s = int(0.12 * SAMPLE_RATE)
            for s in range(dur_s):
                idx = start_s + s
                if idx >= TOTAL_SAMPLES:
                    break
                t = s / SAMPLE_RATE
                env = math.exp(-t * 35.0)
                noise_part = (random.random() * 2.0 - 1.0) * 0.12 * env
                tone_part = math.sin(2.0 * math.pi * 880.0 * t) * 0.08 * env
                val = noise_part + tone_part
                left_channel[idx] += val
                right_channel[idx] += val

    # 5. Master Fade Out at last 1.5 seconds
    fade_start = int((DURATION - 1.8) * SAMPLE_RATE)
    for i in range(fade_start, TOTAL_SAMPLES):
        factor = (TOTAL_SAMPLES - i) / (TOTAL_SAMPLES - fade_start)
        left_channel[i] *= factor
        right_channel[i] *= factor

    # Clamp & export 16-bit stereo WAV
    with wave.open(out_path, "w") as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for i in range(TOTAL_SAMPLES):
            l = max(-1.0, min(1.0, left_channel[i]))
            r = max(-1.0, min(1.0, right_channel[i]))
            l_int = int(l * 32767)
            r_int = int(r * 32767)
            frames.extend(struct.pack("<hh", l_int, r_int))
        wav.writeframes(frames)
    print(f"Generated BGM: {out_path} ({DURATION}s)")

def generate_shutter_sfx(out_path):
    # Generates a soft, satisfying camera shutter click
    sr = 44100
    dur = 0.35
    total = int(sr * dur)
    left = [0.0] * total
    import random
    random.seed(99)
    # Click 1: curtain open (t=0)
    for s in range(int(0.08 * sr)):
        t = s / sr
        env = math.exp(-t * 60.0)
        pop = math.sin(2.0 * math.pi * 320.0 * t) * 0.4 * env
        click = (random.random() * 2.0 - 1.0) * 0.45 * env
        left[s] += pop + click
    # Click 2: curtain close (t=0.09)
    offset = int(0.09 * sr)
    for s in range(int(0.18 * sr)):
        t = s / sr
        env = math.exp(-t * 30.0)
        metal = (math.sin(2.0 * math.pi * 1250.0 * t) * 0.15 +
                 (random.random() * 2.0 - 1.0) * 0.3) * env
        if offset + s < total:
            left[offset + s] += metal

    with wave.open(out_path, "w") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sr)
        frames = bytearray()
        for val in left:
            clamped = max(-1.0, min(1.0, val))
            frames.extend(struct.pack("<h", int(clamped * 32767)))
        wav.writeframes(frames)
    print(f"Generated Shutter SFX: {out_path}")

def generate_chime_sfx(out_path):
    # Generates a gentle crystal sparkle chime (for beauty/preset activation)
    sr = 44100
    dur = 1.2
    total = int(sr * dur)
    left = [0.0] * total
    freqs = [1046.50, 1318.51, 1567.98, 2093.00]  # C6, E6, G6, C7 arpeggio
    for i, f in enumerate(freqs):
        offset = int(i * 0.08 * sr)
        for s in range(int(0.8 * sr)):
            idx = offset + s
            if idx >= total:
                break
            t = s / sr
            env = math.exp(-t * 5.0)
            val = math.sin(2.0 * math.pi * f * t) * 0.18 * env
            left[idx] += val

    with wave.open(out_path, "w") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sr)
        frames = bytearray()
        for val in left:
            clamped = max(-1.0, min(1.0, val))
            frames.extend(struct.pack("<h", int(clamped * 32767)))
        wav.writeframes(frames)
    print(f"Generated Chime SFX: {out_path}")

def generate_swoosh_sfx(out_path):
    # Generates a soft airy whoosh for slide transitions
    sr = 44100
    dur = 0.45
    total = int(sr * dur)
    left = [0.0] * total
    import random
    random.seed(123)
    for s in range(total):
        t = s / sr
        # Pitch sweeps up then down
        sweep = math.sin(math.pi * (t / dur))
        noise = (random.random() * 2.0 - 1.0) * 0.25 * sweep
        tone = math.sin(2.0 * math.pi * (300.0 + 400.0 * sweep) * t) * 0.1 * sweep
        left[s] = noise + tone

    with wave.open(out_path, "w") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sr)
        frames = bytearray()
        for val in left:
            clamped = max(-1.0, min(1.0, val))
            frames.extend(struct.pack("<h", int(clamped * 32767)))
        wav.writeframes(frames)
    print(f"Generated Swoosh SFX: {out_path}")

if __name__ == "__main__":
    audio_dir = "d:\\dev\\gradingpro\\promo-video\\public\\audio"
    os.makedirs(audio_dir, exist_ok=True)
    generate_full_audio(os.path.join(audio_dir, "bgm.wav"))
    generate_shutter_sfx(os.path.join(audio_dir, "shutter.wav"))
    generate_chime_sfx(os.path.join(audio_dir, "chime.wav"))
    generate_swoosh_sfx(os.path.join(audio_dir, "swoosh.wav"))
