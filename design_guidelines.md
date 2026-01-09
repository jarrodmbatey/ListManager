# Design Guidelines: Concurrent List Manager

## Design Approach

**Selected Approach**: Cyberpunk Aesthetic with Modern Productivity Foundations

**Justification**: This is a utility-focused productivity application featuring a striking cyberpunk color palette with deep navy backgrounds, vibrant cyan/turquoise accents, purple secondary colors, and pink/magenta highlights. The dark theme creates an immersive, focused environment while the neon-like accent colors provide clear visual hierarchy.

**Color Palette**:
- **Primary (Cyan/Turquoise)**: HSL 185 85% - Vibrant cyan for primary actions, buttons, and focus states
- **Secondary (Purple)**: HSL 270 45% - Deep purple for secondary elements and surfaces
- **Accent (Pink/Magenta)**: HSL 300 50% - Pink/magenta for highlights and special states
- **Background**: Dark navy (HSL 230 35% 8% in dark mode)
- **Cards/Surfaces**: Slightly elevated navy (HSL 230 35% 11%)
- **Foreground**: Light cyan-tinted white (HSL 200 20% 95%)

**Key Principles**:
- Dark-first design with vibrant neon accents
- Clear visual hierarchy through color contrast
- Touch-optimized interactions with clear visual feedback
- Consistent spatial relationships for cognitive ease
- Purposeful use of elevation and depth to indicate hierarchy

---

## Core Design Elements

### A. Typography

**Font Family**: 
- Primary: Inter (via Google Fonts CDN)
- Monospace: Roboto Mono (for table/data views)

**Type Scale**:
- Block titles: text-lg font-semibold (18px, 600 weight)
- List items Level 0: text-base font-normal (16px)
- List items Level 1-2: text-sm font-normal (14px)
- List items Level 3-4: text-xs font-normal (12px)
- Navigation/UI labels: text-sm font-medium (14px, 500 weight)
- Breadcrumbs: text-xs font-medium (12px)

**Line Height**: Use default Tailwind leading (1.5 for body, 1.25 for headings)

---

### B. Layout System

**Spacing Primitives**: Use Tailwind units of 2, 3, 4, 6, 8, 12, 16
- Component padding: p-4 (blocks), p-3 (list items), p-2 (compact elements)
- Gap between elements: gap-4 (grid), gap-3 (lists), gap-2 (inline elements)
- Section margins: mb-6, mt-8
- Touch target minimum: h-12 w-12 (48px)

**Grid System**:
- Mobile (default): Single column, full width with px-4 container padding
- 2-column: grid-cols-2 gap-3 (when toggled)
- 3-column: grid-cols-3 gap-2 (when toggled, smaller gap for space)
- Each column: Independently scrollable, overflow-y-auto

**Container Structure**:
- Screen wrapper: min-h-screen with pb-20 (space for bottom nav)
- Content area: max-w-screen-2xl mx-auto px-4
- Block tiles: Aspect ratio auto, min-h-32

---

### C. Component Library

**1. Block/Tile Card**:
- Structure: Rounded corners (rounded-lg), border-2 with user-customizable color
- Padding: p-4 internal spacing
- Shadow: shadow-sm (subtle elevation)
- Header: Flex layout with title (flex-1) and collapse/expand icon
- Minimized state: Shows only title + metadata indicator (h-16 max-h-16 overflow-hidden)
- Expanded state: Shows title + item count/preview (h-auto)
- Active/pressed state: scale-95 transform + increased shadow

**2. List Items**:
- Base item: Flex layout, py-3 px-4, border-b border-gray-200 (last item no border)
- Indentation: pl-6 per level (Level 0: pl-4, Level 1: pl-10, Level 2: pl-16, etc.)
- Drag handle: Left side, invisible until long press, shows grip icon
- Content area: flex-1, line-clamp-2 when collapsed
- Right actions: Icons for expand/complete/delete (size-5, tap target p-2)

**3. Multi-Column View**:
- Container: grid with equal column widths, h-[calc(100vh-10rem)]
- Column header: Sticky top-0, bg-white, shadow-sm, p-3, flex with title and "change list" icon
- Column body: overflow-y-scroll, webkit-scrollbar-thin
- Column divider: border-r on all but last column

**4. Bottom Navigation Bar**:
- Fixed bottom-0, w-full, h-16, bg-white, shadow-2xl (strong elevation)
- Grid layout: grid-cols-4, items centered
- Each nav item: Flex column, icon (size-6) + label (text-xs), py-2
- Active state: Icon and text use accent color, font-semibold

**5. Context Menu (Long Press)**:
- Position: Absolute, appears near long-pressed item
- Background: bg-white rounded-xl shadow-2xl
- Padding: p-2
- Menu items: py-3 px-4, rounded-lg, hover:bg-gray-100, flex with icon (size-5) + text (text-sm)
- Dividers: border-t between grouped sections

**6. Gesture Feedback**:
- Long press: Subtle scale-105 + shadow increase
- Drag start: Item lifts with shadow-xl, slight rotation (rotate-2)
- Reorder drop zone: Dashed border-2 with bg-gray-50
- Swipe actions: Reveal action buttons with bg-red-500 (delete) or bg-blue-500 (complete)

**7. Task List Items**:
- Checkbox: rounded border-2, size-5, mr-3, checked state uses checkmark icon
- Completed state: line-through + opacity-50
- Due date: text-xs, text-red-600 if overdue, ml-auto

**8. Shopping List Items**:
- Quantity badge: Rounded-full, bg-gray-100, px-2 py-1, text-xs, mr-2
- Category tag: text-xs, bg-blue-50, px-2 py-0.5, rounded
- Strikethrough when checked, animate to bottom of list

**9. Table View**:
- Grid layout with border-collapse
- Headers: bg-gray-50, font-medium, text-sm, p-3, sticky top-0
- Cells: p-3, border-b, min-w-32, editable on tap
- Responsive: Horizontal scroll on mobile

**10. Search Interface**:
- Full-width input with rounded-full, p-3, pl-10 (icon space), shadow-sm
- Sticky top-0 when scrolling results
- Results: Group by block with block name as subheader
- Highlight matching text: bg-yellow-200

**11. Dashboard View**:
- Masonry-style grid (not uniform heights)
- Larger touch targets: Each block min-h-40
- Reorder mode: Long press on any block, all blocks show grip handles
- "Add to Dashboard" CTA card at end

**12. Breadcrumb Navigation**:
- Horizontal scroll container
- Chevron separators between levels
- Current level: font-semibold
- Tap any level to navigate up

**13. Modals/Overlays**:
- Full-screen on mobile (h-screen)
- Slide-up animation from bottom
- Header: Sticky with close button, title, action button
- Body: p-4, overflow-y-auto

---

### D. Interactions & States

**Tap States**:
- Resting: Default appearance
- Active (pressed): brightness-95, scale-98
- Disabled: opacity-40, pointer-events-none

**Loading States**:
- Skeleton screens for initial load
- Spinner (animate-spin) for actions
- Progress bar for bulk operations

**Empty States**:
- Centered content with icon (size-16), text-gray-400
- CTA button below message
- Illustration style: Simple line icons from Lucide React

---

## Images

This application does NOT use hero images or decorative imagery. All visual elements are functional UI components. Icons used throughout from **Lucide React** icon library for consistency and performance.