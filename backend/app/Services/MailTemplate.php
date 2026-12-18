<?php
declare(strict_types=1);

namespace App\Services;

/**
 * Every e-mail Agnes CRT & LMS sends is built here, so they all look the same: one branded layout, a plain-text twin, a hidden
 * preview line, and a code box or a button where the message needs one. Table layout with inline styles (the only thing mail
 * apps render reliably), no images (many apps block them), readable in light and dark mode.
 * Each builder returns [subject, text, html].
 */
final class MailTemplate
{
    private const BRAND = 'Agnes CRT & LMS';

    private static function e(string $v): string
    {
        return htmlspecialchars($v, ENT_QUOTES, 'UTF-8');
    }

    /** the common frame around every message */
    private static function layout(string $preview, string $heading, string $inner): string
    {
        $brand = self::e(self::BRAND);
        $head = self::e($heading);
        $pre = self::e($preview);
        return <<<HTML
<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>$head</title></head>
<body style="margin:0;padding:0;background-color:#F3F4FA;font-family:'Segoe UI',Helvetica,Arial,sans-serif;color:#14142B;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px">$pre&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#F3F4FA"><tr><td align="center" style="padding:28px 12px">
  <table role="presentation" width="520" cellpadding="0" cellspacing="0" style="width:100%;max-width:520px">
    <tr><td style="padding:0 4px 14px;font-size:13px;color:#5A5E77;text-align:center">$brand</td></tr>
    <tr><td style="background-color:#FFFFFF;border:1px solid #E4E7F1;border-radius:16px;overflow:hidden">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr><td style="background-color:#2E2A8C;padding:24px 32px">
          <div style="font-size:20px;font-weight:700;color:#FFFFFF;letter-spacing:.2px">$brand</div>
          <div style="font-size:12.5px;color:#C7CBF5;margin-top:4px">Learn &bull; Practice &bull; Excel</div>
        </td></tr>
        <tr><td style="padding:32px 32px 8px">
          <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#14142B;font-weight:700">$head</h1>
          $inner
        </td></tr>
        <tr><td style="padding:8px 32px 28px"><div style="border-top:1px solid #E4E7F1;padding-top:16px;font-size:12.5px;line-height:1.6;color:#5A5E77">
          This is an automated message from Agnes IT Solutions. Please do not reply to this email.<br>
          If something looks wrong, contact your College Admin or the Agnes support team.
        </div></td></tr>
      </table>
    </td></tr>
    <tr><td style="padding:16px 8px 0;font-size:12px;color:#8A8EA8;text-align:center">&copy; Agnes IT Solutions &middot; Agnes CRT &amp; LMS</td></tr>
  </table>
</td></tr></table></body></html>
HTML;
    }

    private static function p(string $html): string
    {
        return '<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#14142B">' . $html . '</p>';
    }

    /** a large one-time code, set apart so it is easy to read and copy */
    private static function codeBox(string $code): string
    {
        $c = self::e($code);
        return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px"><tr><td align="center" style="background-color:#EEF0FF;border:1px solid #C7CBF5;border-radius:12px;padding:18px 10px">'
            . '<div style="font-size:12px;letter-spacing:1.2px;text-transform:uppercase;color:#5A5E77;margin-bottom:6px">Your verification code</div>'
            . '<div style="font-family:Consolas,\'Courier New\',monospace;font-size:36px;font-weight:700;letter-spacing:10px;color:#4338CA;padding-left:10px">' . $c . '</div></td></tr></table>';
    }

    /** a button that also works in Outlook */
    private static function button(string $label, string $url): string
    {
        $u = self::e($url);
        $l = self::e($label);
        return '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 18px"><tr><td align="center" bgcolor="#4F46E5" style="border-radius:10px">'
            . '<a href="' . $u . '" target="_blank" style="display:inline-block;padding:13px 28px;font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:10px;font-family:\'Segoe UI\',Arial,sans-serif">' . $l . '</a></td></tr></table>'
            . '<p style="margin:0 0 16px;font-size:12.5px;line-height:1.5;color:#5A5E77">If the button does not work, copy this link into your browser:<br><a href="' . $u . '" style="color:#4338CA;word-break:break-all">' . $u . '</a></p>';
    }

    /** the yellow "keep this private" strip */
    private static function warning(string $html): string
    {
        return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 16px"><tr><td style="background-color:#FEF1D9;border-left:4px solid #D97706;border-radius:8px;padding:12px 14px;font-size:13.5px;line-height:1.55;color:#6B4208">' . $html . '</td></tr></table>';
    }

    /** a small table of the person's own details (label => value), empty values left out */
    private static function detailsCard(array $details): string
    {
        $rows = '';
        foreach ($details as $label => $value) {
            if (trim((string)$value) === '') { continue; }
            $rows .= '<tr><td style="padding:5px 0;font-size:13.5px;color:#5A5E77;width:38%;vertical-align:top">' . self::e((string)$label) . '</td><td style="padding:5px 0;font-size:14px;color:#14142B;font-weight:600;vertical-align:top">' . self::e((string)$value) . '</td></tr>';
        }
        return $rows === '' ? '' : '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px"><tr><td style="background-color:#F3F4FA;border-radius:12px;padding:12px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' . $rows . '</table></td></tr></table>';
    }

    private static function detailsText(array $details): string
    {
        $out = '';
        foreach ($details as $label => $value) {
            if (trim((string)$value) !== '') { $out .= "$label: $value\n"; }
        }
        return $out;
    }

    /** @param array<string,string> $account who the code is for (name of college, sign-in ID), shown so the person knows which account it is */
    public static function resetCode(string $name, string $code, int $minutes, array $account = []): array
    {
        $n = self::e($name);
        $html = self::layout("Your password reset code is $code. It expires in $minutes minutes.", 'Reset your password',
            self::p("Hello $n,") . self::p('We received a request to reset the password of your Agnes CRT &amp; LMS account:')
            . self::detailsCard($account) . self::p('Enter this code on the password reset screen:')
            . self::codeBox($code)
            . self::p("The code is valid for <b>$minutes minutes</b> and can be used only once. If you ask for a new code, this one stops working.")
            . self::warning('<b>Never share this code with anyone.</b> Agnes staff will never ask for it. If you did not request a password reset, you can ignore this email. Your password has not been changed.'));
        $text = "Hello $name,\n\nWe received a request to reset the password of your Agnes CRT & LMS account.\n" . self::detailsText($account) . "\nYour verification code: $code\n\n"
            . "The code is valid for $minutes minutes and can be used once. If you ask for a new code, this one stops working.\n\n"
            . "Never share this code with anyone. Agnes staff will never ask for it.\nIf you did not request a password reset, ignore this email; your password has not changed.\n\n-- Agnes CRT & LMS (automated message, please do not reply)\n";
        return ['Your Agnes CRT & LMS password reset code', $text, $html];
    }

    /** account activation: a link to choose the password, plus the one-time code */
    public static function activation(string $name, array $details, string $link, string $code, string $life, string $invitedBy = ''): array
    {
        $n = self::e($name);
        $by = $invitedBy !== '' ? ' ' . self::e($invitedBy) . ' has invited you to join.' : '';
        $html = self::layout('Activate your Agnes CRT & LMS account and choose your password.', 'Welcome to Agnes CRT & LMS',
            self::p("Hello $n,") . self::p('Your Agnes CRT &amp; LMS account is ready.' . $by . ' These are your details:')
            . self::detailsCard($details) . self::p('Choose your password to start learning:')
            . self::button('Activate my account', $link)
            . self::p('When asked, enter this one-time code:') . self::codeBox($code)
            . self::p("The link and the code work for <b>$life</b>.")
            . self::warning('<b>Do not share this email, the link or the code.</b> If you were not expecting it, ignore this message or tell your College Admin.'));
        $text = "Hello $name,\n\nYour Agnes CRT & LMS account is ready." . ($invitedBy !== '' ? " $invitedBy has invited you to join." : '') . "\n\n" . self::detailsText($details) . "\nActivate your account and choose your password:\n$link\n\nOne-time code to enter: $code\n\n"
            . "The link and the code work for $life.\nDo not share this email, the link or the code.\n\n-- Agnes CRT & LMS (automated message, please do not reply)\n";
        return ['Activate your Agnes CRT & LMS account', $text, $html];
    }

    /** the Super Admin's "send a test email" */
    public static function test(): array
    {
        $html = self::layout('Email delivery is working.', 'Your email setup works',
            self::p('This is a test message from Agnes CRT &amp; LMS.') . self::p('If you can read this, your server can send email. Password reset codes and account activation links will reach people the same way.')
            . self::warning('Nothing needs to be done. You can delete this message.'));
        return ['Agnes CRT & LMS test message', "This is a test message from Agnes CRT & LMS.\nIf you can read this, your server can send email.\nNothing needs to be done.\n", $html];
    }
}
