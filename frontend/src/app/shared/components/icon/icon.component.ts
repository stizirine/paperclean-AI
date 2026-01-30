import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';
import { IconName } from '@core/models/enums';

const ICON_PATHS: Record<IconName, string[]> = {
  [IconName.Dashboard]: ['M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z'],
  [IconName.Document]: ['M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z', 'M14 3v6h6'],
  [IconName.User]: ['M20 21a8 8 0 1 0-16 0', 'M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z'],
  [IconName.Settings]: ['M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z', 'M19.4 15a1.7 1.7 0 0 0 .34 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .3 1.7 1.7 0 0 0-.82 1.47V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-.82-1.47 1.7 1.7 0 0 0-1-.3 1.7 1.7 0 0 0-1.82.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.3-1 1.7 1.7 0 0 0-1.47-.82H2a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.47-.82 1.7 1.7 0 0 0 .3-1 1.7 1.7 0 0 0-.34-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 7.1 4.6c.3 0 .7-.1 1-.3A1.7 1.7 0 0 0 8.92 2.8V2a2 2 0 1 1 4 0v.09c0 .6.3 1.1.82 1.47.3.2.7.3 1 .3a1.7 1.7 0 0 0 1.82-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 7c0 .3.1.7.3 1 .2.5.7.82 1.47.82H22a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.47.82c-.2.3-.3.7-.3 1Z'],
  [IconName.Billing]: ['M3 6h18v12H3z', 'M3 10h18', 'M7 14h4'],
  [IconName.Usage]: ['M3 20h18', 'M6 20V8', 'M12 20V4', 'M18 20v-6'],
  [IconName.Text]: ['M4 6h16', 'M4 12h16', 'M4 18h10'],
  [IconName.Speed]: ['M13 3a9 9 0 1 0 8.7 6.2', 'M12 12l4-4', 'M12 3v2'],
  [IconName.Mail]: ['M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z', 'm22 8-10 6L2 8'],
  [IconName.Menu]: ['M3 6h18', 'M3 12h18', 'M3 18h18'],
  [IconName.Attachment]: ['M8 12.5 15.5 5a4 4 0 1 1 5.7 5.6l-9 9a6 6 0 1 1-8.4-8.5l8.5-8.4'],
  [IconName.Style]: ['M12 3c-4.4 0-8 3.1-8 7 0 1.8.8 3.5 2 4.7.8.8 1 1.8.8 2.9l-.1.4h10.6c1.1 0 2-.9 2-2 0-.6-.3-1.2-.8-1.6l-1.1-.9c-.7-.6-1.1-1.4-1.1-2.3 0-4.1-3.6-7.2-7.3-7.2Z', 'M10 19h4', 'M9 22h6'],
  [IconName.Search]: ['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z', 'm21 21-4.3-4.3'],
  [IconName.Robot]: ['M7 7h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z', 'M12 3v4', 'M10 12h.01', 'M14 12h.01', 'M9 15h6'],
  [IconName.Sparkles]: ['M12 2l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z', 'M19 5l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z'],
  [IconName.Rocket]: ['M12 2c3 2 5 6 5 10v6l-5-2-5 2v-6c0-4 2-8 5-10Z', 'M12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z', 'M12 22c1.5-1 2.5-2.5 2.5-4.5h-5C9.5 19.5 10.5 21 12 22Z'],
};

@Component({
  selector: 'app-icon',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.scss',
})
export class IconComponent {
  name = input.required<IconName>();
  size = input(20);
  strokeWidth = input(1.8);
  color = input('currentColor');

  get paths(): string[] {
    return ICON_PATHS[this.name()] ?? ICON_PATHS[IconName.Document];
  }
}
