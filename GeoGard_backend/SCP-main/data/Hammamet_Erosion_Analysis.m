
clc;
clear;
close all;
% Project folder
folder = fullfile(pwd, 'images');
% Find all GeoTIFF images
files = dir(fullfile(folder, '*.tif'));
fprintf('Number of images: %d\n', length(files));
% Read the first image
filename = fullfile(folder, files(1).name);
[A, R] = readgeoraster(filename);
% Display image
figure;
imshow(A);
title(files(1).name, 'Interpreter', 'none');
