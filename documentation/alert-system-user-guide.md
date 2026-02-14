# Alert System - User Guide

**PSA Port Command Center - Alert Management**

---

## Overview

The PSA Port Command Center features a three-tiered alert system designed for 24/7 maritime operations:

- 🔴 **CRITICAL** - Requires immediate acknowledgment, blocks UI
- 🟡 **WARNING** - Important but non-blocking, dismissible
- 🔵 **INFO** - Informational, accessible via bell icon

---

## Critical Alerts

### When They Appear
Critical alerts appear as a **full-screen modal** that blocks all interaction with the dashboard until acknowledged.

### Visual Indicators
- Red pulsing border animation
- Time since alert was triggered (updates every second)
- Auto-escalation timer (when alert will escalate)
- Related equipment information

### Audio Alert
- Urgent beeping sound (880Hz)
- 6 beeps over 3 seconds
- Only plays for NEW alerts (not on refresh)
- Can be muted with sound toggle

### How to Acknowledge
**Method 1: Mouse**
1. Click "ACKNOWLEDGE ALERT" button
2. Button changes to "CONFIRM ACKNOWLEDGE" (amber)
3. Click again to confirm
4. Modal disappears

**Method 2: Keyboard**
1. Press ESC key
2. Confirmation prompt appears
3. Press ESC again to confirm
4. Modal disappears

### After Acknowledgment
- Alert marked as "✓ Acknowledged" in alert drawer
- Modal won't reappear for that alert
- Bell icon turns white (if no more critical alerts)
- State persists across page refreshes

---

## Warning Alerts

### When They Appear
Warning alerts appear as a **yellow banner** below the "Automated Intelligence Summary" section.

### Visual Indicators
- Amber/yellow glow with pulsing animation
- Warning triangle icon
- Category and message
- Related equipment (if applicable)

### Audio Alert
- Single gentle tone (440Hz, 100ms)
- Only plays for NEW warnings
- Can be muted with sound toggle

### How to Dismiss
Click the **X button** on the right side of the banner.

### After Dismissal
- Banner disappears immediately
- Warning will **reappear after 5 minutes** if still active
- Helps prevent ignoring persistent issues

### Multiple Warnings
If multiple warnings exist:
- Shows count badge: "2 Active Warnings"
- Displays first warning message
- "View All Warnings" button appears (optional)

---

## Info Alerts

### Where to Find Them
Info alerts are **non-intrusive** and shown only in the alert drawer.

### Visual Indicator
- Badge on bell icon shows count (e.g., "3")
- No audio alert
- No blocking or banner

### How to View
1. Click bell icon in header
2. Alert drawer opens
3. Filter to "Info" if needed

---

## Bell Icon Indicator

### Visual States

**🔴 Red Bell** = Unacknowledged critical alerts exist
- No badge shown
- Immediate visual warning
- Click to open drawer

**⚪ White Bell + Badge** = Only info alerts
- Badge shows count (e.g., "3")
- Everything else acknowledged
- Click to open drawer

**⚪ White Bell (no badge)** = All clear
- No unacknowledged alerts
- System operating normally

---

## Alert Drawer

### How to Open
Click the **bell icon** in the top-right header.

### Features

**Filtering**
- All (default)
- Critical only
- Warning only
- Info only

**Sorting**
- Newest (default)
- Oldest
- Severity (Critical → Warning → Info)

**Actions**
- **Acknowledge** (critical alerts) - Red button
- **Dismiss** (warning alerts) - Amber button
- **Status** (acknowledged alerts) - Green "✓ Acknowledged" badge

**Display**
- Alert severity badge (color-coded)
- Category name
- Timestamp (relative: "5m ago", "2h ago")
- Full message text
- Related equipment

**Footer**
- Shows filtered count: "Showing X of Y alerts"

### How to Close
- Click X button in header
- Click dark backdrop area
- Press ESC key (if no modal open)

---

## Sound Control

### Sound Toggle Location
Speaker icon in header (next to bell icon)

### States

**🔊 Green Speaker** = Sounds enabled
- New alerts will play audio
- Hover: "Alert sounds enabled (click to mute)"

**🔇 Gray Speaker** = Sounds muted
- No audio for new alerts
- Hover: "Alert sounds muted (click to unmute)"

### Sounds Played
- **Critical:** 880Hz beeping, 6 beeps over 3 seconds
- **Warning:** 440Hz tone, single 100ms beep
- **Info:** No sound

### Preference Persistence
Your mute/unmute choice is saved and persists across:
- Page refreshes
- Browser restarts
- Different tabs

---

## Keyboard Shortcuts

| Key | Action | Context |
|-----|--------|---------|
| ESC | Show confirmation | Critical alert modal (first press) |
| ESC | Acknowledge alert | Critical alert modal (second press) |
| ESC | Close drawer | Alert drawer open |
| Tab | Navigate | Focus through buttons |
| Enter/Space | Activate | Focused button |

---

## Best Practices

### For Operators

**Critical Alerts**
- ✅ Acknowledge immediately - they block workflow
- ✅ Read the message before acknowledging
- ✅ Note related equipment for investigation
- ✅ Check alert drawer for acknowledged alerts history

**Warning Alerts**
- ✅ Review before dismissing
- ✅ Remember they reappear after 5 minutes
- ✅ Use "View All Warnings" if multiple exist
- ✅ Don't repeatedly dismiss - investigate root cause

**Info Alerts**
- ✅ Check bell icon badge periodically
- ✅ Review during shift changes
- ✅ Use drawer filters to focus on relevant alerts

**Sound Management**
- ✅ Keep sounds enabled during normal operations
- ✅ Mute during shift handovers or meetings
- ✅ Re-enable sounds after muting

### For Shift Handovers

1. **Open alert drawer**
2. **Filter to "Critical"** - Review all acknowledged critical alerts
3. **Filter to "Warning"** - Review active warnings
4. **Note equipment** - Share which systems had issues
5. **Check history** - Acknowledged alerts show who acknowledged them

---

## Troubleshooting

### "I dismissed a warning but it keeps coming back"
This is by design. Warnings auto-reappear after 5 minutes if the underlying issue persists. Investigate and resolve the root cause.

### "Sounds aren't playing"
1. Check speaker icon - is it muted (gray)?
2. Check browser sound settings
3. Some browsers block audio until user interaction
4. Refresh page and try clicking something first

### "I acknowledged a critical alert but the bell is still red"
You may have multiple critical alerts. The modal shows one at a time. Keep acknowledging until all critical alerts are handled.

### "Alert drawer shows 'No alerts found'"
Try changing the filter from "Critical/Warning/Info" back to "All". You may have a filter active.

### "Bell icon has no badge but drawer shows alerts"
This means only acknowledged alerts exist, or you have critical alerts (red bell, no badge). Click the bell to see details.

---

## FAQ

**Q: Can I re-acknowledge an alert after acknowledging it?**  
A: Acknowledged alerts show a green "✓ Acknowledged" badge. They cannot be re-acknowledged. If the same issue occurs again, a new alert will be generated.

**Q: How long do acknowledged alerts stay in the drawer?**  
A: Acknowledged alerts persist for the current browser session. They clear when you close the browser.

**Q: What happens if I have 10 critical alerts?**  
A: The modal shows one at a time. After acknowledging the first, the second appears immediately. Continue until all are acknowledged.

**Q: Can I mute only critical alerts?**  
A: No, the sound toggle mutes all alert sounds (critical, warning, and info). It's all or nothing.

**Q: Does the alert drawer work on mobile?**  
A: Yes, it's fully responsive. On mobile, it takes up the full screen width.

**Q: What does "Total: 3" mean on the bell icon?**  
A: That's the count badge showing 3 info alerts. If the bell is red, there are also critical alerts.

---

## Quick Reference Card

```
CRITICAL ALERTS          WARNING ALERTS           INFO ALERTS
━━━━━━━━━━━━━━━━        ━━━━━━━━━━━━━━━━        ━━━━━━━━━━━━━━━━
🔴 Full-screen modal    🟡 Yellow banner         🔵 Bell icon badge
🔊 Urgent beeping       🔊 Gentle tone           🔇 No sound
⌨️  ESC x2 to ack       ❌ Click X to dismiss    👆 Click bell to view
🔴 Red bell icon        ⏰ Reappears in 5min     📊 Drawer only

BELL ICON STATES         SOUND TOGGLE
━━━━━━━━━━━━━━━━        ━━━━━━━━━━━━━━━━
🔴 Red = Critical       🔊 Green = Enabled
⚪ White + badge = Info  🔇 Gray = Muted
⚪ White = All clear
```

---

**Need Help?** Contact your system administrator or refer to the full technical documentation at `documentation/alert-system-implementation.md`.
