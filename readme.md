# Custom New Tab Page

A sleek, keyboard-driven new tab page that displays time, wallpaper background, and hierarchical shortcuts with multi-key navigation sequences. This is meant to be used as a new browser tab page, for quick navigation to the next page after you start a new tab.

## Screenshots

### Main Interface
<img width="2256" height="1422" alt="image" src="https://github.com/user-attachments/assets/5e3560be-5d12-4f9a-bf2c-2602601e917f" />

### Redirect Screen
<img width="2256" height="1421" alt="image" src="https://github.com/user-attachments/assets/5c6865f1-fc5e-49bc-a9de-e4fe38c4554c" />

## Features

- **Live Clock** - Shows current time and date in the corner
- **Custom Wallpaper** - Automatically loads `Wallpaper.jpg` or `background.png` from icons folder
- **Keyboard Navigation** - Navigate shortcuts using key sequences (e.g., S → O → E)
- **Hierarchical Shortcuts** - Organize links in nested categories

## How It Works

### Navigation System
The page uses a tree-based navigation where each shortcut has a key binding:

1. **Single-key shortcuts** - Press a key to instantly navigate (e.g., `i` for Instagram)
2. **Multi-key sequences** - Press keys in sequence to drill down (e.g., `s` → `o` → `e` for Courses → OS → Evaluation)
3. **Backspace/Escape** - Go up one level in the hierarchy

### File Structure
```
newtab/
├── index.html          # Main page with embedded shortcuts
├── styles.css          # Styling and layout
├── script.js           # Navigation logic and parsing
└── icons/
    ├── Wallpaper.jpg   # Background image
    ├── Instagram.png   # Shortcut icons
    └── ...
```

## Customization

### Adding/Editing Shortcuts

Edit the shortcuts embedded in the `<script id="rawtxt" type="text/plain">` block inside `index.html`. Format:
```
URL Title Key
```

For nested shortcuts, use `|--->`  indentation:
```
https://example.com/ MainSite m
|---> https://example.com/sub1 SubPage1 1
|---> https://example.com/sub2 SubPage2 2
|---> |---> https://example.com/sub2/deep DeepLink d
```

**Examples:**
- `https://www.instagram.com/ Instagram i` - Single key shortcut
- Multi-level navigation for course materials:
  ```
  https://university.edu/courses Courses s
  |---> https://university.edu/os OS o
  |---> |---> https://university.edu/os/eval Evaluation e
  ```

### Adding Icons

1. Place icon files in the `icons/` folder
2. Name them after the shortcut title (e.g., `Instagram.png` for "Instagram")
3. Supported formats: PNG
4. If a child shortcut doesn't have an icon, it will use its parent's icon

### Changing Wallpaper

Place your wallpaper in the `icons/` folder with the name:
- `Wallpaper.jpg`

### Customizing Appearance

Edit `styles.css` to modify:
- **Colors**: Change CSS variables in `:root`
- **Card size**: Adjust grid properties in `.shortcuts`
- **Time display**: Modify `.time` and `.date` classes
- **Background overlay**: Adjust `.overlay` opacity

## Usage

**Browser New Tab**: Set as your browser's new tab page (method varies by browser)

## License

MIT License - Feel free to modify and distribute.
