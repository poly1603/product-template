# Fix encoding corruption in Vue files
# Pattern: Chinese char's last UTF-8 byte was lost, producing U+FFFD followed by ?

$replacements = @{
    # Format: corrupted pattern = correct text
    # Note: the ? in the corrupted pattern is actually < that got swallowed
}

$files = Get-ChildItem D:\WorkBench\product-template\packages\*-module\admin\views\*.vue -ErrorAction SilentlyContinue

foreach ($file in $files) {
    $content = [System.IO.File]::ReadAllText($file.FullName, [System.Text.Encoding]::UTF8)
    $original = $content
    
    # Replace all corrupted Chinese characters before closing tags
    # Pattern: [partial char = FFFD][?/tag>] should be [correct char][</tag>]
    
    # Common words: X + </tag>  where X's last byte was eaten
    $content = $content -replace ([char]0x7406 + [char]0xFFFD + '\?/div>'), ([char]0x7406 + [char]0x5458 + '</div>')  # 管理员
    $content = $content -replace ([char]0x72B6 + [char]0xFFFD + '\?/div>'), ([char]0x72B6 + [char]0x6001 + '</div>')  # 状态
    $content = $content -replace ([char]0x72B6 + [char]0xFFFD + '\?/h3>'), ([char]0x72B6 + [char]0x6001 + '</h3>')    # 状态
    $content = $content -replace ([char]0x636E + [char]0xFFFD + '\?/span>'), ([char]0x636E + [char]0x5E93 + '</span>')# 数据库
    $content = $content -replace ([char]0x8BBE + [char]0xFFFD + '\?/p>'), ([char]0x8BBE + [char]0x7F6E + '</p>')      # 设置
    $content = $content -replace ([char]0x4FE1 + [char]0xFFFD + '\?-->'), ([char]0x4FE1 + [char]0x606F + ' -->')      # 信息
    $content = $content -replace ([char]0x767B + [char]0xFFFD + '\?-->'), ([char]0x767B + [char]0x5F55 + ' -->')      # 登录
    
    # Common words: X + "> (in attribute values like label="状态">)
    $content = $content -replace ([char]0x72B6 + [char]0xFFFD + '\?>'), ([char]0x72B6 + [char]0x6001 + '">')          # 状态">
    $content = $content -replace ([char]0x7248 + [char]0xFFFD + '\?>'), ([char]0x7248 + [char]0x672C + '">')          # 版本">
    $content = $content -replace ([char]0x6A21 + [char]0xFFFD + '\?>'), ([char]0x6A21 + [char]0x5F0F + '">')          # 模式">
    $content = $content -replace ([char]0x6807 + [char]0xFFFD + '\?>'), ([char]0x6807 + [char]0x9898 + '">')          # 标题">
    $content = $content -replace ([char]0x5361 + [char]0xFFFD + '\?>'), ([char]0x5361 + [char]0x7247 + '">')          # 卡片">
    
    # Common words: X + ' (before closing single quote in template expressions)  
    $content = $content -replace "'" + ([char]0x672A + [char]0x8FDE + [char]0xFFFD) + "\?", "'未连接'"               # 未连接
    $content = $content -replace "'" + ([char]0x8FD0 + [char]0x884C + [char]0xFFFD) + "\?", "'运行中'"               # 运行中
    $content = $content -replace "'" + ([char]0x5DF2 + [char]0x505C + [char]0xFFFD) + "\?", "'已停止'"               # 已停止
    $content = $content -replace "'" + ([char]0x5DF2 + [char]0x53D1 + [char]0xFFFD) + "\?", "'已发布'"               # 已发布
    $content = $content -replace "'" + ([char]0x53EF + [char]0xFFFD) + "\?", "'可选'"                                 # 可选
    $content = $content -replace "'" + ([char]0x8349 + [char]0xFFFD) + "\?", "'草稿'"                                 # 草稿
    $content = $content -replace "'" + ([char]0x672A + [char]0x6FC0 + [char]0xFFFD) + "\?", "'未激活'"               # 未激活
    $content = $content -replace "'" + ([char]0x5DF2 + [char]0x7981 + [char]0xFFFD) + "\?", "'已禁用'"               # 已禁用
    $content = $content -replace "'" + ([char]0x5DF2 + [char]0x7ED1 + [char]0xFFFD) + "\?", "'已绑定'"               # 已绑定
    $content = $content -replace "'" + ([char]0x672A + [char]0x7ED1 + [char]0xFFFD) + "\?", "'未绑定'"               # 未绑定
    $content = $content -replace "'" + ([char]0x65B0 + [char]0x7A97 + [char]0xFFFD) + "\?", "'新窗口'"               # 新窗口
    
    # Common words: X + " (before closing double quote in placeholders)
    $content = $content -replace ([char]0x540D + [char]0xFFFD) + '\? />', ([char]0x540D + [char]0x79F0 + '" />')      # 名称" />
    $content = $content -replace ([char]0x7F16 + [char]0xFFFD) + '\? />', ([char]0x7F16 + [char]0x7801 + '" />')      # 编码" />
    $content = $content -replace ([char]0x63CF + [char]0xFFFD) + '\?', ([char]0x63CF + [char]0x8FF0 + '"')            # 描述"
    $content = $content -replace ([char]0x6635 + [char]0xFFFD) + '\? />', ([char]0x6635 + [char]0x79F0 + '" />')      # 昵称" />
    $content = $content -replace ([char]0x90AE + [char]0xFFFD) + '\? />', ([char]0x90AE + [char]0x7BB1 + '" />')      # 邮箱" />
    $content = $content -replace ([char]0x59D3 + [char]0xFFFD) + '\? />', ([char]0x59D3 + [char]0x540D + '" />')      # 姓名" />
    $content = $content -replace ([char]0x5BC6 + [char]0xFFFD) + '\?', ([char]0x5BC6 + [char]0x7801 + '"')            # 密码"
    $content = $content -replace ([char]0x5185 + [char]0xFFFD) + '\?', ([char]0x5185 + [char]0x5BB9)                  # 内容
    
    # Words ending before </span> or </t-radio> etc.
    $content = $content -replace ([char]0x5361 + [char]0xFFFD + '\?/span>'), ([char]0x5361 + [char]0x7247 + '</span>')# 卡片
    $content = $content -replace ([char]0x53F7 + [char]0xFFFD + '\?/label>'), ([char]0x53F7 + '</label>')              # 号
    $content = $content -replace ([char]0x624B + [char]0x673A + [char]0xFFFD + '\?/label>'), ([char]0x624B + [char]0x673A + [char]0x53F7 + '</label>') # 手机号
    $content = $content -replace ([char]0x624B + [char]0x673A + [char]0xFFFD + '\?/div>'), ([char]0x624B + [char]0x673A + [char]0x53F7 + '</div>')     # 手机号
    $content = $content -replace ([char]0x7EC7 + [char]0xFFFD + '\?/div>'), ([char]0x7EC7 + [char]0x7EC7 + '</div>')  # ...
    
    # Generic: replace remaining FFFD? with context-aware fixes
    # 简介 (intro)
    $content = $content -replace ([char]0x7B80 + [char]0xFFFD + '\?/label>'), ([char]0x7B80 + [char]0x4ECB + '</label>')
    # 角色 (role)
    $content = $content -replace ([char]0x89D2 + [char]0xFFFD + '\?/span>'), ([char]0x89D2 + [char]0x8272 + '</span>')
    # 日志 (log)
    $content = $content -replace ([char]0x65E5 + [char]0xFFFD) + '\?', ([char]0x65E5 + [char]0x5FD7 + "'")
    # 会话 (session) 
    $content = $content -replace ([char]0x4F1A + [char]0xFFFD) + '\?', ([char]0x4F1A + [char]0x8BDD + "'")
    # 用户数 (user count)
    $content = $content -replace ([char]0x6237 + [char]0xFFFD) + '\?', ([char]0x6237 + [char]0x6570 + "'")
    
    # 所有 (all) - in comments like 所有
    $content = $content -replace ([char]0x6240 + [char]0xFFFD), ([char]0x6240 + [char]0x6709)
    
    # 链接 (link)
    $content = $content -replace ([char]0x94FE + [char]0xFFFD + '\?'), ([char]0x94FE + [char]0x63A5 + "'")
    
    # 未设置昵称 (not set nickname)
    $content = $content -replace ([char]0x6635 + [char]0xFFFD) + "\?", ([char]0x6635 + [char]0x79F0 + "'")
    
    # 完整 (complete)
    $content = $content -replace ([char]0x5B8C + [char]0xFFFD + '\?'), ([char]0x5B8C + [char]0x6574 + "'")
    # 一致 (consistent)
    $content = $content -replace ([char]0x4E00 + [char]0xFFFD + '\?'), ([char]0x4E00 + [char]0x81F4 + "'")
    # 6位 (6 digits)
    $content = $content -replace ('6' + [char]0xFFFD + '\?'), ('6' + [char]0x4F4D + "'")
    # 下线 (offline)
    $content = $content -replace ([char]0x4E0B + [char]0xFFFD + '\?'), ([char]0x4E0B + [char]0x7EBF + "'")
    # 组织 (org)
    $content = $content -replace ([char]0x7EC4 + [char]0xFFFD + '\?/div>'), ([char]0x7EC4 + [char]0x7EC7 + '</div>')
    
    # 例如：(for example:) — the ： was corrupted
    $content = $content -replace ([char]0x5982 + [char]0xFFFD + '\?'), ([char]0x5982 + [char]0xFF1A)
    
    # 男/女 before </t-radio>
    $content = $content -replace ([char]0x7537 + [char]0xFFFD + '\?/t-radio>'), ([char]0x7537 + '</t-radio>')
    $content = $content -replace ([char]0x5973 + [char]0xFFFD + '\?/t-radio>'), ([char]0x5973 + '</t-radio>')
    
    # 无(none) before closing paren
    $content = $content -replace ([char]0xFFFD + '\?\('), ([char]0x65E0 + '(')
    
    # Handle "搜索邮箱或姓名" placeholder
    $content = $content -replace ([char]0x59D3 + [char]0xFFFD) + '\?', ([char]0x59D3 + [char]0x540D + '"')
    
    if ($content -ne $original) {
        [System.IO.File]::WriteAllText($file.FullName, $content, (New-Object System.Text.UTF8Encoding $false))
        Write-Output "Fixed: $($file.Name)"
    }
}

# Verify no remaining corruption
$remaining = 0
foreach ($file in $files) {
    $matches = Select-String -Path $file.FullName -Pattern ([char]0xFFFD)
    if ($matches) {
        $remaining++
        Write-Output "Still corrupted: $($file.Name) ($($matches.Count) occurrences)"
        $matches | ForEach-Object { Write-Output "  Line $($_.LineNumber): $($_.Line.Trim().Substring(0, [Math]::Min(80, $_.Line.Trim().Length)))" }
    }
}

if ($remaining -eq 0) {
    Write-Output "`nAll files clean!"
} else {
    Write-Output "`n$remaining files still have corruption"
}
