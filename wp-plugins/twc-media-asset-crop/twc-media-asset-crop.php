<?php
/**
 * Plugin Name: TWC - Media Asset Crop
 * Description: Adds a focal point, an optional mobile image and a size/crop guide to TWC Media Assets. Exposes "focal_point" and "media_mobile" on GET /wc/v3/asset. Data is stored in one option; deactivate to remove everything from the API.
 * Version: 1.0.0
 * Author: The Watch Collections
 * Requires Plugins: woocommerce
 */

if (!defined('ABSPATH')) exit;

class TWC_Media_Asset_Crop {

  const OPTION    = 'twc_media_asset_crop';
  const MENU_SLUG = 'twc-media-assets';

  /**
   * Where each asset is shown on the frontend, measured at 1440px (desktop) and 375px (mobile).
   * Ratio = width / height of the visible slot. 0 = not shown at that size.
   * Breakpoint between desktop and mobile is 1280px unless noted.
   */
  public static function slots() {
    $hero    = ['desktop' => 2.0, 'mobile' => 0.92];
    $banner  = ['desktop' => 2.57, 'mobile' => 1.25];
    $cta     = ['desktop' => 0, 'mobile' => 0.78, 'note' => 'Desktop shows the whole image (contain).'];
    $card34  = ['desktop' => 0.75, 'mobile' => 0.75];

    return [
      'our-collection-1' => ['page' => '/collections hero'] + $hero,
      'sell-1'           => ['page' => '/sell hero', 'desktop' => 2.0, 'mobile' => 0.58],
      'about-us-hero'    => ['page' => '/about-us hero', 'desktop' => 1.6, 'mobile' => 0.46],
      'banner_video_1'   => ['page' => 'Home video banner (poster)', 'desktop' => 1.6, 'mobile' => 0.46],
      'banner_video_2'   => ['page' => 'Home video banner (poster)', 'desktop' => 1.6, 'mobile' => 0.46],
      'home-1'           => ['page' => 'Home section 1', 'desktop' => 2.57, 'mobile' => 1.29, 'note' => 'Anchored to the bottom by default.'],
      'home-2'           => ['page' => 'Home section 2', 'desktop' => 2.57, 'mobile' => 1.29, 'note' => 'Anchored to the bottom by default.'],
      'sell-6'           => ['page' => '/sell banner'] + $banner,
      'reserve-5'        => ['page' => '/reserve banner'] + $banner,
      'reserve-6'        => ['page' => '/reserve banner'] + $banner,
      'about-us-1'       => ['page' => '/about-us banner'] + $banner,
      'reserve-1'        => ['page' => '/reserve hero carousel', 'desktop' => 0.8, 'mobile' => 0.6],
      'reserve-2'        => ['page' => '/reserve hero carousel', 'desktop' => 0.8, 'mobile' => 0.6],
      'reserve-3'        => ['page' => '/reserve hero carousel', 'desktop' => 0.8, 'mobile' => 0.6],
      'home-3'           => ['page' => 'Home CTA'] + $cta,
      'our-collection-2' => ['page' => '/collections CTA'] + $cta,
      'product-detail-1' => ['page' => 'Product detail CTA'] + $cta,
      'sell-11'          => ['page' => '/sell CTA'] + $cta,
      'about-us-4'       => ['page' => '/about-us', 'desktop' => 1.5, 'mobile' => 0.75],
      'home-4'           => ['page' => 'Home Sell card', 'desktop' => 0.78, 'mobile' => 0.93],
      'home-5'           => ['page' => 'Home Reserve card', 'desktop' => 0.78, 'mobile' => 0.93],
      'header-1'         => ['page' => 'Menu > By Brand (desktop only)', 'desktop' => 3.2, 'mobile' => 0],
      'about-us-2'       => ['page' => '/about-us'] + $card34,
      'home-service-6'   => ['page' => 'Home services', 'note' => 'Stretched to fit: use exactly 3:4.'] + $card34,
      'home-service-7'   => ['page' => 'Home services', 'note' => 'Stretched to fit: use exactly 3:4.'] + $card34,
      'home-service-8'   => ['page' => 'Home services', 'note' => 'Stretched to fit: use exactly 3:4.'] + $card34,
    ];
  }

  public static function init() {
    add_action('admin_enqueue_scripts', [__CLASS__, 'enqueue']);
    // Runs before the Media Asset save handler (priority 10), which redirects and exits.
    add_action('admin_post_twc_save_asset', [__CLASS__, 'save'], 5);
    add_filter('rest_post_dispatch', [__CLASS__, 'add_to_rest'], 10, 3);
  }

  /** All stored crop settings, keyed by asset name. */
  public static function get_all() {
    $all = get_option(self::OPTION, []);
    return is_array($all) ? $all : [];
  }

  private static function clamp_percent($v) {
    $v = is_numeric($v) ? (float) $v : 50;
    return max(0, min(100, round($v, 1)));
  }

  // ── Save (from the Media Assets edit form) ─────────────────────────

  public static function save() {
    if (!current_user_can('manage_woocommerce')) return;
    if (!isset($_POST['twc_asset_nonce']) || !wp_verify_nonce($_POST['twc_asset_nonce'], 'twc_save_asset')) return;
    if (!isset($_POST['twc_crop_fx'])) return; // form rendered without our panel

    $name = isset($_POST['twc_name']) ? sanitize_text_field(wp_unslash($_POST['twc_name'])) : '';
    if (class_exists('TWC_Media_Asset_API') && method_exists('TWC_Media_Asset_API', 'sanitize_name')) {
      $name = TWC_Media_Asset_API::sanitize_name($name);
    }
    if ($name === '') return;

    $all = self::get_all();

    // Asset renamed: move its settings to the new name.
    $asset_id = isset($_POST['asset_id']) ? intval($_POST['asset_id']) : 0;
    if ($asset_id && class_exists('TWC_Media_Asset_API')) {
      global $wpdb;
      $table = $wpdb->prefix . TWC_Media_Asset_API::TABLE_NAME;
      $old_name = $wpdb->get_var($wpdb->prepare("SELECT name FROM {$table} WHERE id = %d", $asset_id));
      if ($old_name && $old_name !== $name) unset($all[$old_name]);
    }

    $fx = self::clamp_percent($_POST['twc_crop_fx']);
    $fy = self::clamp_percent($_POST['twc_crop_fy'] ?? 50);
    $mobile_id = isset($_POST['twc_crop_mobile_id']) ? absint($_POST['twc_crop_mobile_id']) : 0;
    if ($mobile_id && get_post_type($mobile_id) !== 'attachment') $mobile_id = 0;

    if ($fx == 50 && $fy == 50 && !$mobile_id) {
      unset($all[$name]); // defaults: nothing to store
    } else {
      $all[$name] = ['fx' => $fx, 'fy' => $fy, 'mobile_id' => $mobile_id];
    }
    update_option(self::OPTION, $all, false);
  }

  // ── REST: add focal_point + media_mobile to /wc/v3/asset ───────────

  private static function format_media($id) {
    $id = absint($id);
    if (!$id) return null;
    $post = get_post($id);
    if (!$post || $post->post_type !== 'attachment') return null;
    $meta = wp_get_attachment_metadata($id);
    return [
      'id'        => $id,
      'title'     => $post->post_title,
      'alt'       => get_post_meta($id, '_wp_attachment_image_alt', true),
      'mime_type' => $post->post_mime_type,
      'url'       => wp_get_attachment_url($id),
      'width'     => is_array($meta) && isset($meta['width']) ? (int) $meta['width'] : null,
      'height'    => is_array($meta) && isset($meta['height']) ? (int) $meta['height'] : null,
    ];
  }

  private static function enrich($asset, $all) {
    if (!is_array($asset) || !isset($asset['name'])) return $asset;
    $c = $all[$asset['name']] ?? [];
    $asset['focal_point']  = [
      'x' => isset($c['fx']) ? (float) $c['fx'] : 50,
      'y' => isset($c['fy']) ? (float) $c['fy'] : 50,
    ];
    $asset['media_mobile'] = !empty($c['mobile_id']) ? self::format_media($c['mobile_id']) : null;
    return $asset;
  }

  public static function add_to_rest($response, $server, $request) {
    if (!($response instanceof WP_REST_Response) || $request->get_method() !== 'GET') return $response;
    $route = $request->get_route();
    if (strpos($route, '/wc/v3/asset') !== 0) return $response;

    $data = $response->get_data();
    $all  = self::get_all();

    if (isset($data['data']) && is_array($data['data'])) {
      foreach ($data['data'] as $i => $asset) {
        $data['data'][$i] = self::enrich($asset, $all);
      }
    } elseif (is_array($data) && isset($data['name'])) {
      $data = self::enrich($data, $all);
    } else {
      return $response;
    }

    $response->set_data($data);
    return $response;
  }

  // ── Admin UI on the Media Assets add/edit screen ───────────────────

  public static function enqueue($hook) {
    if (strpos((string) $hook, self::MENU_SLUG) === false) return;
    $action = isset($_GET['action']) ? sanitize_key($_GET['action']) : '';
    if ($action !== 'edit' && $action !== 'add') return;

    wp_enqueue_media();

    $data = [];
    foreach (self::get_all() as $name => $c) {
      $data[$name] = [
        'fx'         => (float) ($c['fx'] ?? 50),
        'fy'         => (float) ($c['fy'] ?? 50),
        'mobile_id'  => (int) ($c['mobile_id'] ?? 0),
        'mobile_url' => !empty($c['mobile_id']) ? wp_get_attachment_url($c['mobile_id']) : '',
      ];
    }

    wp_register_script('twc-media-asset-crop', false, ['jquery'], '1.0.0', true);
    wp_enqueue_script('twc-media-asset-crop');
    wp_add_inline_script(
      'twc-media-asset-crop',
      'window.twcMAC = ' . wp_json_encode(['slots' => self::slots(), 'data' => $data]) . ';',
      'before'
    );
    wp_add_inline_script('twc-media-asset-crop', self::admin_js());

    wp_register_style('twc-media-asset-crop', false, [], '1.0.0');
    wp_enqueue_style('twc-media-asset-crop');
    wp_add_inline_style('twc-media-asset-crop', self::admin_css());
  }

  private static function admin_css() {
    return '
      .twc-mac { max-width: 760px; }
      .twc-mac-picker { position: relative; display: inline-block; max-width: 100%; cursor: crosshair; line-height: 0; border: 1px solid #c3c4c7; }
      .twc-mac-picker img { max-width: 100%; max-height: 320px; display: block; }
      .twc-mac-dot { position: absolute; width: 18px; height: 18px; margin: -9px 0 0 -9px; border-radius: 50%;
        border: 3px solid #fff; box-shadow: 0 0 0 2px #2271b1, 0 1px 4px rgba(0,0,0,.5); pointer-events: none; }
      .twc-mac-frames { display: flex; gap: 16px; align-items: flex-end; margin: 12px 0; flex-wrap: wrap; }
      .twc-mac-frame { background-color: #1d1d1d; background-repeat: no-repeat; background-size: cover; border: 1px solid #c3c4c7; }
      .twc-mac-frame-label { font-size: 12px; color: #50575e; margin-top: 4px; }
      .twc-mac-guide { background: #f6f7f7; border-left: 4px solid #2271b1; padding: 8px 12px; margin: 8px 0 12px; }
      .twc-mac-mobile-preview img { max-height: 160px; border: 1px solid #c3c4c7; display: block; margin-bottom: 6px; }
    ';
  }

  private static function admin_js() {
    return <<<'JS'
(function ($) {
  $(function () {
    var D = window.twcMAC || {}, SLOTS = D.slots || {}, DATA = D.data || {};
    var $form = $('form.twc-asset-form');
    var $preview = $('#twc_media_preview');
    if (!$form.length || !$preview.length) return;

    var nameNow = function () { return ($('#twc_name').val() || '').trim(); };
    var cur = DATA[nameNow()] || {};
    var fx = cur.fx != null ? cur.fx : 50, fy = cur.fy != null ? cur.fy : 50;
    var mobileId = cur.mobile_id || 0, mobileUrl = cur.mobile_url || '';

    var $fx = $('<input type="hidden" name="twc_crop_fx">').val(fx);
    var $fy = $('<input type="hidden" name="twc_crop_fy">').val(fy);
    var $mid = $('<input type="hidden" name="twc_crop_mobile_id">').val(mobileId);
    $form.append($fx, $fy, $mid);

    var $row = $(
      '<tr><th scope="row"><label>Crop &amp; mobile</label></th><td><div class="twc-mac">' +
        '<div class="twc-mac-guide"></div>' +
        '<p class="description">Click the most important part of the image (for example the watch). ' +
        'When the frame is cropped, this point stays visible.</p>' +
        '<div class="twc-mac-picker"><img alt=""><span class="twc-mac-dot"></span></div>' +
        '<div class="twc-mac-frames"></div>' +
        '<p><strong>Mobile image (optional)</strong> &mdash; used below 1280px instead of the main image.</p>' +
        '<div class="twc-mac-mobile-preview"></div>' +
        '<p><button type="button" class="button twc-mac-mobile-select">Select mobile image</button> ' +
        '<button type="button" class="button twc-mac-mobile-remove">Remove</button> ' +
        '<button type="button" class="button-link twc-mac-reset" style="margin-left:8px">Reset focal point</button></p>' +
      '</div></td></tr>'
    );
    $preview.closest('tr').after($row);

    var $img = $row.find('.twc-mac-picker img'), $dot = $row.find('.twc-mac-dot');

    var mainUrl = function () {
      var $i = $preview.find('img').first();
      // The form shows a cropped thumbnail (e.g. -150x150.jpg); use the full-size file so the
      // focal point maps onto the real image.
      return $i.length ? ($i.attr('src') || '').replace(/-\d+x\d+(\.[a-z0-9]+)(\?.*)?$/i, '$1') : '';
    };

    var frame = function (url, ratio, width, label) {
      if (!ratio) return '';
      var h = Math.round(width / ratio);
      if (h > 260) { width = Math.round(260 * ratio); h = 260; }
      return '<div><div class="twc-mac-frame" style="width:' + width + 'px;height:' + h + 'px;' +
        'background-image:url(\'' + url.replace(/'/g, '%27') + '\');background-position:' + fx + '% ' + fy + '%"></div>' +
        '<div class="twc-mac-frame-label">' + label + ' (' + ratio + ':1)</div></div>';
    };

    var render = function () {
      var url = mainUrl();
      $row.find('.twc-mac-picker').toggle(!!url);
      if (url) $img.attr('src', url);
      $dot.css({ left: fx + '%', top: fy + '%' });
      $fx.val(fx); $fy.val(fy); $mid.val(mobileId);

      var slot = SLOTS[nameNow()];
      var guide;
      if (slot) {
        var rec = [];
        if (slot.desktop) rec.push('desktop ' + slot.desktop + ':1 (e.g. 2560 &times; ' + Math.round(2560 / slot.desktop) + ' px)');
        if (slot.mobile) rec.push('mobile ' + slot.mobile + ':1 (e.g. 1080 &times; ' + Math.round(1080 / slot.mobile) + ' px)');
        guide = '<strong>Shown on:</strong> ' + slot.page + '<br><strong>Visible shape:</strong> ' + rec.join(' &middot; ') +
          (slot.note ? '<br>' + slot.note : '');
      } else {
        guide = 'No size guide for this asset name yet. The focal point still applies wherever it is cropped.';
      }
      $row.find('.twc-mac-guide').html(guide);

      var frames = '';
      if (url && slot) {
        frames += frame(url, slot.desktop, 300, 'Desktop');
        frames += frame(mobileUrl || url, slot.mobile, 140, mobileUrl ? 'Mobile (mobile image)' : 'Mobile');
      }
      $row.find('.twc-mac-frames').html(frames);

      $row.find('.twc-mac-mobile-preview').html(mobileUrl ? '<img src="' + mobileUrl + '" alt="">' : '');
      $row.find('.twc-mac-mobile-remove').toggle(!!mobileId);
    };

    $row.on('click', '.twc-mac-picker', function (e) {
      var r = $img[0].getBoundingClientRect();
      fx = Math.round(Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)));
      fy = Math.round(Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100)));
      render();
    });
    $row.on('click', '.twc-mac-reset', function () { fx = 50; fy = 50; render(); });

    var picker;
    $row.on('click', '.twc-mac-mobile-select', function () {
      if (!window.wp || !wp.media) return;
      if (!picker) {
        picker = wp.media({ title: 'Select mobile image', library: { type: 'image' }, multiple: false, button: { text: 'Use as mobile image' } });
        picker.on('select', function () {
          var a = picker.state().get('selection').first().toJSON();
          mobileId = a.id; mobileUrl = a.url; render();
        });
      }
      picker.open();
    });
    $row.on('click', '.twc-mac-mobile-remove', function () { mobileId = 0; mobileUrl = ''; render(); });

    $('#twc_name').on('input change', render);
    new MutationObserver(render).observe($preview[0], { childList: true, subtree: true, attributes: true });
    render();
  });
})(jQuery);
JS;
  }
}

TWC_Media_Asset_Crop::init();
