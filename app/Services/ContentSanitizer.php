<?php

namespace App\Services;

use HTMLPurifier;
use HTMLPurifier_Config;

class ContentSanitizer
{
    private ?HTMLPurifier $purifier = null;

    public function clean(?string $html): string
    {
        if ($html === null || trim($html) === '') {
            return '';
        }

        return $this->purifier()->purify($html);
    }

    /**
     * Strip all tags, useful for excerpts.
     */
    public function plainText(?string $html, int $limit = 300): string
    {
        $text = trim(html_entity_decode(strip_tags($html ?? ''), ENT_QUOTES | ENT_HTML5));

        return \Illuminate\Support\Str::limit($text, $limit);
    }

    private function purifier(): HTMLPurifier
    {
        if ($this->purifier) {
            return $this->purifier;
        }

        $config = HTMLPurifier_Config::createDefault();
        $config->set('HTML.Allowed', implode(',', [
            'p[style]', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'strike',
            'ul', 'ol', 'li', 'h1[style]', 'h2[style]', 'h3[style]', 'h4[style]',
            'blockquote', 'pre', 'code', 'hr',
            'a[href|title|target|rel]',
            'img[src|alt|title|width|height|data-media-id]',
            'table', 'thead', 'tbody', 'tr', 'th', 'td',
        ]));
        $config->set('CSS.AllowedProperties', 'text-align');
        $config->set('HTML.TargetBlank', true);
        $config->set('URI.AllowedSchemes', ['http' => true, 'https' => true, 'mailto' => true, 'tel' => true]);
        $config->set('AutoFormat.RemoveEmpty', true);
        $config->set('Cache.DefinitionImpl', null);
        $config->set('Attr.AllowedFrameTargets', ['_blank']);

        // HTMLPurifier has no native support for HTML5 data-* attributes.
        // Register the editor's media reference attribute on the image
        // element so usage tracking survives sanitization.
        $definition = $config->getHTMLDefinition(true);
        $definition->addAttribute('img', 'data-media-id', 'Text');

        return $this->purifier = new HTMLPurifier($config);
    }
}
