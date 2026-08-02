# Nortis AI Academy Design System

## 🎨 Color Palette

### Primary Colors
- **Primary (Deep Forest Green)**: `#004d40` - Main brand color
- **Secondary (Elegant Gold)**: `#D4AF37` - Accent color
- **Primary Foreground**: `#ffffff` - Text on primary backgrounds
- **Secondary Foreground**: `#1a1a1a` - Text on secondary backgrounds

### Neutral Colors
- **Background**: `#ffffff` (light) / `#1a1a1a` (dark)
- **Foreground**: `#1a1a1a` (light) / `#ffffff` (dark)
- **Card**: `#ffffff` - Card backgrounds
- **Muted**: `#f5f5f5` - Subtle backgrounds
- **Muted Foreground**: `#6b7280` - Secondary text
- **Border**: `rgba(0, 0, 0, 0.1)` - Default borders

### Semantic Colors
- **Destructive**: `#dc2626` - Errors, delete actions
- **Success**: Green shades - Success states
- **Warning**: Amber shades - Warning states
- **Info**: Blue shades - Information

---

## 📐 Spacing & Layout

### Padding Classes
- `p-4` (16px) - Mobile padding
- `p-6` (24px) - Tablet padding  
- `p-8` (32px) - Desktop padding

### Container
- Max width: `max-w-7xl` for most pages
- Always center: `mx-auto`

### Background Pattern
```jsx
className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8"
```

---

## 🔲 Border Radius

- **Small elements**: `rounded-lg` (8px) - Icons, small buttons
- **Medium elements**: `rounded-xl` (12px) - Buttons, inputs, badges
- **Large elements**: `rounded-2xl` (16px) - Cards, modals
- **Extra large**: `rounded-3xl` (24px) - Hero sections, special cards

---

## 🎭 Shadows

- **Default**: `shadow-lg` - Standard elevation
- **Hover**: `shadow-xl` - Elevated on hover
- **Maximum**: `shadow-2xl` - Modals, popovers

---

## 🔤 Typography

### Font Family
- **Primary Font**: Inter (loaded from Google Fonts)
- Fallback: system fonts

### Font Sizes
- **Display**: `text-4xl` (36px) - Page titles
- **Heading 1**: `text-3xl` (30px) - Section titles
- **Heading 2**: `text-2xl` (24px) - Card titles
- **Heading 3**: `text-xl` (20px) - Subsections
- **Body**: `text-base` (16px) - Default text
- **Small**: `text-sm` (14px) - Helper text
- **Extra Small**: `text-xs` (12px) - Labels

### Font Weights
- **Bold**: `font-bold` (700) - Titles, emphasis
- **Semibold**: `font-semibold` (600) - Labels
- **Medium**: `font-medium` (500) - Body text
- **Normal**: `font-normal` (400) - Regular text

---

## 🎯 Reusable Components

### 1. PageHeader
Use for consistent page headers across all pages.

```tsx
import { PageHeader } from "../../components/ui/PageHeader";
import { Users } from "lucide-react";

<PageHeader
  title="User Management"
  description="Manage user accounts and permissions"
  icon={Users}
  action={<Button>Add User</Button>} // Optional
/>
```

### 2. Card
Use for all card-based layouts.

```tsx
import { Card } from "../../components/ui/Card";
import { Users } from "lucide-react";

<Card
  title="Statistics"
  icon={Users}
  action={<Button size="sm">View All</Button>}
  hover={true} // Enable hover effects
>
  {/* Card content */}
</Card>
```

### 3. StatCard
Use for dashboard statistics.

```tsx
import { StatCard } from "../../components/ui/StatCard";
import { Users } from "lucide-react";

<StatCard
  title="Total Users"
  value={1234}
  icon={Users}
  color="primary" // primary | secondary | success | warning
  trend={{ value: 12, isPositive: true }} // Optional
  description="Active this month" // Optional
/>
```

### 4. Button
**ALWAYS** use the Button component, never create custom buttons.

```tsx
import { Button } from "../../components/Button";

<Button 
  variant="primary" // primary | secondary | outline | ghost
  size="md" // sm | md | lg
  onClick={handleClick}
>
  Click Me
</Button>
```

### 5. Input
Use for all form inputs.

```tsx
import { Input } from "../../components/ui/Input";
import { Mail } from "lucide-react";

<Input
  label="Email Address"
  type="email"
  placeholder="Enter your email"
  icon={Mail} // Optional
  error={errors.email} // Optional
  helperText="We'll never share your email" // Optional
  value={email}
  onChange={(e) => setEmail(e.target.value)}
/>
```

### 6. Table
Use for data tables.

```tsx
import { Table, TableRow, TableCell } from "../../components/ui/Table";

<Table headers={["Name", "Email", "Role", "Actions"]}>
  {users.map((user) => (
    <TableRow key={user.id}>
      <TableCell>{user.name}</TableCell>
      <TableCell>{user.email}</TableCell>
      <TableCell>
        <Badge variant="primary">{user.role}</Badge>
      </TableCell>
      <TableCell>
        <Button size="sm">Edit</Button>
      </TableCell>
    </TableRow>
  ))}
</Table>
```

### 7. Badge
Use for labels and status indicators.

```tsx
import { Badge } from "../../components/ui/Badge";

<Badge 
  variant="success" // default | primary | secondary | success | warning | danger
  size="md" // sm | md | lg
>
  Active
</Badge>
```

### 8. Alert
Use for success/error messages.

```tsx
import { Alert } from "../../components/ui/Alert";

<Alert 
  variant="success" // success | error | warning | info
  title="Success!" // Optional
  onClose={() => setSuccess("")} // Optional
>
  Your changes have been saved.
</Alert>
```

### 9. LoadingSpinner
Use for loading states.

```tsx
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";

// Full screen loader
<LoadingSpinner fullScreen text="Loading..." />

// Inline loader
<LoadingSpinner size="md" />
```

---

## 🎬 Animations

### Motion Library
Use `motion/react` for all animations.

```tsx
import { motion } from "motion/react";

<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  transition={{ delay: 0.1 }}
>
  {/* Content */}
</motion.div>
```

### Common Animation Patterns

#### Fade In
```tsx
initial={{ opacity: 0 }}
animate={{ opacity: 1 }}
```

#### Slide Up
```tsx
initial={{ opacity: 0, y: 20 }}
animate={{ opacity: 1, y: 0 }}
```

#### Scale In
```tsx
initial={{ scale: 0.9, opacity: 0 }}
animate={{ scale: 1, opacity: 1 }}
```

#### Hover Effect
```tsx
whileHover={{ y: -4, scale: 1.02 }}
transition={{ type: "spring", stiffness: 300 }}
```

---

## 📋 Standard Page Template

```tsx
import { PageHeader } from "../../components/ui/PageHeader";
import { Card } from "../../components/ui/Card";
import { Button } from "../../components/Button";
import { LoadingSpinner } from "../../components/ui/LoadingSpinner";
import { Alert } from "../../components/ui/Alert";
import { Icon } from "lucide-react";

export default function PageName() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  if (loading) {
    return <LoadingSpinner fullScreen text="Loading..." />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/10 to-background p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <PageHeader
          title="Page Title"
          description="Page description"
          icon={Icon}
        />

        {/* Messages */}
        {success && <Alert variant="success">{success}</Alert>}
        {error && <Alert variant="error">{error}</Alert>}

        {/* Content */}
        <Card title="Section Title">
          {/* Your content here */}
        </Card>
      </div>
    </div>
  );
}
```

---

## ✅ Checklist for New Pages

- [ ] Use `PageHeader` component
- [ ] Use consistent background gradient
- [ ] Use `Card` component for sections
- [ ] Use `Button` component (never custom buttons)
- [ ] Use `Input` component for forms
- [ ] Use `Table` component for data tables
- [ ] Use `Badge` for status labels
- [ ] Use `Alert` for messages
- [ ] Use `LoadingSpinner` for loading states
- [ ] Use `motion` for animations
- [ ] Use consistent spacing (p-4/6/8)
- [ ] Use consistent border radius (rounded-xl/2xl)
- [ ] Use consistent shadows (shadow-lg/xl)
- [ ] Mobile responsive (grid-cols-1 md:grid-cols-2 lg:grid-cols-4)

---

## 🚫 Don'ts

❌ Don't create custom button styles - always use `<Button>`  
❌ Don't use inline styles  
❌ Don't mix border radius sizes inconsistently  
❌ Don't use custom colors - use theme variables  
❌ Don't skip animations on interactive elements  
❌ Don't forget mobile responsiveness  
❌ Don't use different padding patterns  

---

## ✨ Best Practices

✅ Always use theme colors (primary, secondary, etc.)  
✅ Always use provided UI components  
✅ Always add hover effects to interactive elements  
✅ Always use motion animations for page transitions  
✅ Always handle loading and error states  
✅ Always test on mobile, tablet, and desktop  
✅ Always maintain 8px grid spacing  
✅ Always use Inter font family  

---

This design system ensures **100% consistency** across all pages and components in Nortis AI Academy!
