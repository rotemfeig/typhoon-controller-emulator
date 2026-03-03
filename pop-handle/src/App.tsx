import { useMemo, useState } from 'react'
import './App.css'

type SideId = 'front' | 'back'
type ButtonType = 'push' | 'flap-push' | 'slider' | 'hat' | 'joystick' | 'toggle-ud' | 'toggle-lr' | 'pressure-trigger' | 'pin'

interface ButtonDefinition {
  id: string
  label: string
  type: ButtonType
  /**
   * Position of the button center as a percentage
   * of the joystick side width/height (0–100).
   */
  xPercent: number
  yPercent: number
  /**
   * Optional icon/photo to render inside the button.
   * You can set this to an imported image or a URL.
   */
  iconSrc?: string
}

interface JoystickSideConfig {
  id: SideId
  name: string
  /**
   * Optional background image for the whole joystick side.
   * For example: import leftHandle from './assets/left-handle.png'
   */
  handleImageSrc?: string
  buttons: ButtonDefinition[]
}

interface JoystickButtonProps {
  sideId: SideId
  config: ButtonDefinition
}

function JoystickButton({ config }: JoystickButtonProps) {
  const [isActive, setIsActive] = useState(false)
  const [hatDir, setHatDir] = useState<string | null>(null)

  const style = useMemo(
    () => ({
      left: `${config.xPercent}%`,
      top: `${config.yPercent}%`,
    }),
    [config.xPercent, config.yPercent],
  )

  // Determine the CSS class based on the type
  let typeClass = ''
  let specialStructure = null

  switch (config.type) {
    case 'push':
      typeClass = 'btn-push'
      break
    case 'flap-push':
      typeClass = 'btn-flap-push'
      // Could add flap-open state logic here in the future
      break
    case 'slider':
      typeClass = 'btn-slider'
      specialStructure = <div className="slider-thumb" />
      break
    case 'hat':
      typeClass = `btn-hat ${hatDir ? `dir-${hatDir}` : ''}`
      break
    case 'joystick':
      typeClass = 'btn-joystick'
      break
    case 'toggle-ud':
      typeClass = 'btn-toggle-ud'
      break
    case 'toggle-lr':
      typeClass = 'btn-toggle-lr'
      specialStructure = <div className="dial-indicator" />
      break
    case 'pressure-trigger':
      typeClass = 'btn-pressure-trigger'
      break
    case 'pin':
      typeClass = 'btn-pin'
      break
  }

  // Simulate active state on mouse/touch
  const handlers = {
    onMouseDown: () => setIsActive(true),
    onMouseUp: () => {
      setIsActive(false)
      setHatDir(null)
    },
    onMouseLeave: () => {
      setIsActive(false)
      setHatDir(null)
    },
    onTouchStart: () => setIsActive(true),
    onTouchEnd: () => {
      setIsActive(false)
      setHatDir(null)
    },
    // For the hat switch, let's simulate a direction based on where they click
    onMouseMove: (e: React.MouseEvent) => {
      if (config.type === 'hat' && isActive) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
        const clickX = e.clientX - rect.left - rect.width / 2
        const clickY = e.clientY - rect.top - rect.height / 2
        // Simple quadrant detection
        if (Math.abs(clickX) > Math.abs(clickY)) {
          setHatDir(clickX > 0 ? 'right' : 'left')
        } else {
          setHatDir(clickY > 0 ? 'down' : 'up')
        }
      }
    }
  }

  return (
    <div
      className={`joystick-button ${typeClass} ${isActive ? 'active' : ''}`}
      style={style}
      {...handlers}
    >
      <div className="joystick-button-visual">
        {specialStructure}
        {config.iconSrc ? (
          <img
            src={config.iconSrc}
            alt={config.label}
            className="joystick-button-image"
          />
        ) : (
          <span className="joystick-button-placeholder">{config.label}</span>
        )}
      </div>
    </div>
  )
}

function App() {
  /**
   * This is the ONLY place you need to touch to
   * change the joystick layout or inject photos.
   *
   * - To move a button: change xPercent / yPercent.
   * - To attach a photo: set iconSrc to an imported image.
   * - To add/remove buttons: edit the arrays below.
   */
  const joystickSides: JoystickSideConfig[] = useMemo(
    () => [
      {
        id: 'front',
        name: 'Front view (pilot side)',
        // Example (once you have an image file):
        // handleImageSrc: frontHandleImage,
        buttons: [
          {
            id: 'front-top-hat',
            label: 'Upper Hat',
            type: 'hat',
            xPercent: 65,
            yPercent: 20,
          },
          {
            id: 'front-top-joy',
            label: 'Upper Joy',
            type: 'joystick',
            xPercent: 50,
            yPercent: 28,
          },
          {
            id: 'front-top-ud',
            label: 'Upper UD',
            type: 'toggle-ud',
            xPercent: 32,
            yPercent: 26,
          },
          {
            id: 'front-top-lr',
            label: 'Mode LR',
            type: 'toggle-lr',
            xPercent: 32,
            yPercent: 42,
          },
          {
            id: 'front-side-joy',
            label: 'Side Joy',
            type: 'joystick',
            xPercent: 75,
            yPercent: 60,
          },
          {
            id: 'front-trigger',
            label: 'Trigger',
            type: 'pressure-trigger',
            xPercent: 20,
            yPercent: 40,
          },
          {
            id: 'front-side-pin',
            label: 'Side Pin',
            type: 'pin',
            xPercent: 22,
            yPercent: 62,
          },
          {
            id: 'front-base-btn',
            label: 'Base Btn',
            type: 'push',
            xPercent: 50,
            yPercent: 85,
          }
        ],
      },
      {
        id: 'back',
        name: 'Back view (cable side)',
        buttons: [
          {
            id: 'back-top-flap',
            label: 'Top Flap',
            type: 'flap-push',
            xPercent: 75,
            yPercent: 30,
          },
          {
            id: 'back-mid-slider',
            label: 'Slider',
            type: 'slider',
            xPercent: 75,
            yPercent: 45,
          },
          {
            id: 'back-bot-push',
            label: 'Bot Push',
            type: 'push',
            xPercent: 50,
            yPercent: 85,
          },
        ],
      },
    ],
    [],
  )

  return (
    <div className="app">
      <header className="app-header">
        <h1>Typhoon Controller Joystick Layout</h1>
        <p>
          Front and back views of the same joystick. Adjust button positions and
          attach photos directly in the TypeScript config.
        </p>
      </header>

      <main className="joystick-sides-container">
        {joystickSides.map((side) => (
          <section key={side.id} className="joystick-side">
            <h2 className="joystick-side-title">{side.name}</h2>
            <div className="joystick-side-body">
              <div
                className={`joystick-handle-outline joystick-handle-outline-${side.id}`}
              >
                {side.handleImageSrc && (
                  <img
                    src={side.handleImageSrc}
                    alt={`${side.name} handle`}
                    className="joystick-handle-image"
                  />
                )}
                {side.buttons.map((button) => (
                  <JoystickButton
                    key={button.id}
                    sideId={side.id}
                    config={button}
                  />
                ))}
              </div>
            </div>
          </section>
        ))}
      </main>

      <footer className="app-footer">
        <p>
          To wire real photos, import your images in `App.tsx` and assign them
          to the appropriate button `iconSrc` or `handleImageSrc`.
        </p>
      </footer>
    </div>
  )
}

export default App
